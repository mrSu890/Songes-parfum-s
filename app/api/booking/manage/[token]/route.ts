import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { bookAppointment, isSlotOffered } from "@/lib/booking"
import { apptMail, getAppointment, publicAppt } from "@/lib/appointments"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const UUID = /^[0-9a-f-]{36}$/i

/* Lien « Gérer mon rendez-vous » (dans les mails) : voir, annuler, déplacer */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!UUID.test(token)) return NextResponse.json({ error: "not_found" }, { status: 404 })
  const a = await getAppointment({ token })
  if (!a) return NextResponse.json({ error: "not_found" }, { status: 404 })
  return NextResponse.json({ appointment: publicAppt(a) })
}

export async function POST(req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!UUID.test(token)) return NextResponse.json({ error: "not_found" }, { status: 404 })
  const a = await getAppointment({ token })
  if (!a) return NextResponse.json({ error: "not_found" }, { status: 404 })
  if (a.status !== "confirmed" || Date.parse(a.start_at) < Date.now()) return NextResponse.json({ error: "locked" }, { status: 409 })

  const b = await req.json().catch(() => null)

  if (b?.action === "cancel") {
    await supabaseAdmin.from("appointments").update({ status: "cancelled", cancelled_at: new Date().toISOString(), updated_at: new Date().toISOString() }).eq("id", a.id)
    const fresh = await getAppointment({ id: a.id })
    if (fresh) await apptMail("appointment_cancelled", fresh)
    return NextResponse.json({ ok: true, appointment: fresh ? publicAppt(fresh) : null })
  }

  if (b?.action === "move" && typeof b.start === "string" && !Number.isNaN(Date.parse(b.start)) && a.service_id) {
    const offered = await isSlotOffered(a.service_id, b.start, a.id)
    if (!offered.ok || !offered.end) return NextResponse.json({ error: "slot_full" }, { status: 409 })
    // nouveau rendez-vous au nouveau créneau, l'ancien est annulé (sans mail d'annulation)
    const r = await bookAppointment({
      serviceId: a.service_id,
      start: new Date(b.start).toISOString(),
      end: offered.end,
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
    if ("error" in r) return NextResponse.json({ error: r.error }, { status: r.error === "slot_full" ? 409 : 500 })
    await supabaseAdmin
      .from("appointments")
      .update({ status: "cancelled", cancelled_at: new Date().toISOString(), updated_at: new Date().toISOString(), staff_note: [a.staff_note, "Déplacé par le client."].filter(Boolean).join("\n") })
      .eq("id", a.id)
    if (a.staff_note) await supabaseAdmin.from("appointments").update({ staff_note: a.staff_note }).eq("id", r.id)
    const fresh = await getAppointment({ id: r.id })
    if (fresh) await apptMail("appointment_confirmed", fresh)
    return NextResponse.json({ ok: true, appointment: fresh ? publicAppt(fresh) : null })
  }

  return NextResponse.json({ error: "invalid" }, { status: 400 })
}
