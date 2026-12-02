import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { bookAppointment, shopTimeToDate } from "@/lib/booking"
import { adminAppt, apptMail, getAppointment } from "@/lib/appointments"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const STATUSES = ["confirmed", "honored", "cancelled", "no_show"]

export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const a = await getAppointment({ id })
  if (!a) return NextResponse.json({ error: "Rendez-vous introuvable" }, { status: 404 })
  // un résumé du client pour préparer le rendez-vous
  const [hist, note, wish] = await Promise.all([
    supabaseAdmin.from("appointments").select("status, start_at").eq("email", a.email).neq("id", a.id),
    supabaseAdmin.from("customer_notes").select("notes, liked_product_ids").eq("email", a.email).maybeSingle(),
    a.user_id
      ? supabaseAdmin.from("wishlist").select("products (id, name, slug)").eq("user_id", a.user_id)
      : Promise.resolve({ data: [] as any[] }),
  ])
  const past = (hist.data ?? []) as { status: string; start_at: string }[]
  return NextResponse.json({
    appointment: adminAppt(a),
    customer: {
      visits: past.filter((p) => p.status === "honored").length,
      noShows: past.filter((p) => p.status === "no_show").length,
      notes: note.data?.notes ?? null,
      tryList: ((wish.data ?? []) as any[]).map((w) => w.products).filter(Boolean),
    },
  })
}

/* PATCH : statut, note, ou déplacement { date, time } ; notify=false pour ne pas prévenir le client */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const a = await getAppointment({ id })
  if (!a) return NextResponse.json({ error: "Rendez-vous introuvable" }, { status: 404 })
  const b = await req.json().catch(() => null)
  if (!b) return NextResponse.json({ error: "Requête invalide" }, { status: 400 })
  const notify = b.notify !== false
  const now = new Date().toISOString()

  // déplacer
  if (b.date && b.time) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.date)) || !/^\d{2}:\d{2}$/.test(String(b.time)) || !a.service_id) return NextResponse.json({ error: "Date ou heure invalide" }, { status: 400 })
    const dur = a.appointment_services?.duration_min ?? Math.round((Date.parse(a.end_at) - Date.parse(a.start_at)) / 60000)
    const start = shopTimeToDate(b.date, b.time)
    const end = new Date(start.getTime() + dur * 60000)
    const r = await bookAppointment({
      serviceId: a.service_id,
      start: start.toISOString(),
      end: end.toISOString(),
      email: a.email,
      firstName: a.first_name,
      lastName: a.last_name,
      phone: a.phone,
      productId: a.product_id,
      message: a.message,
      locale: a.locale,
      userId: a.user_id,
      source: a.source,
      ignoreId: a.id,
    })
    if ("error" in r) return NextResponse.json({ error: r.error === "slot_full" ? "Ce créneau est déjà complet" : "Déplacement impossible" }, { status: r.error === "slot_full" ? 409 : 500 })
    await supabaseAdmin.from("appointments").update({ staff_note: a.staff_note }).eq("id", r.id)
    await supabaseAdmin
      .from("appointments")
      .update({ status: "cancelled", cancelled_at: now, updated_at: now, staff_note: [a.staff_note, "Déplacé par la boutique."].filter(Boolean).join("\n") })
      .eq("id", a.id)
    const fresh = await getAppointment({ id: r.id })
    if (fresh && notify) await apptMail("appointment_confirmed", fresh)
    return NextResponse.json({ ok: true, appointment: fresh ? adminAppt(fresh) : null })
  }

  const patch: Record<string, unknown> = { updated_at: now }
  if (typeof b.staff_note === "string") patch.staff_note = b.staff_note.slice(0, 4000) || null
  if (typeof b.status === "string") {
    if (!STATUSES.includes(b.status)) return NextResponse.json({ error: "Statut inconnu" }, { status: 400 })
    patch.status = b.status
    patch.cancelled_at = b.status === "cancelled" ? now : null
  }
  const { error } = await supabaseAdmin.from("appointments").update(patch).eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const fresh = await getAppointment({ id })
  if (fresh && b.status === "cancelled" && a.status !== "cancelled" && notify && Date.parse(a.start_at) > Date.now()) await apptMail("appointment_cancelled", fresh)
  return NextResponse.json({ ok: true, appointment: fresh ? adminAppt(fresh) : null })
}
