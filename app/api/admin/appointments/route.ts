import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { EMAIL_RE, bookAppointment, clean, cleanPhoneInput, loadServices, shopTimeToDate } from "@/lib/booking"
import { APPT_COLUMNS, adminAppt, apptMail, getAppointment, type ApptRow } from "@/lib/appointments"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* GET ?scope=upcoming|past|all  ou  ?from=ISO&to=ISO (agenda) ; &status=… &q=… */
export async function GET(req: Request) {
  const u = new URL(req.url)
  const scope = u.searchParams.get("scope") ?? "upcoming"
  const from = u.searchParams.get("from")
  const to = u.searchParams.get("to")
  const status = u.searchParams.get("status")
  const q = (u.searchParams.get("q") ?? "").trim().toLowerCase()
  const nowIso = new Date().toISOString()

  let query = supabaseAdmin.from("appointments").select(APPT_COLUMNS)
  if (from && to) query = query.gte("start_at", from).lt("start_at", to).order("start_at", { ascending: true })
  else if (scope === "upcoming") query = query.gte("start_at", new Date(Date.now() - 3 * 3600e3).toISOString()).order("start_at", { ascending: true })
  else if (scope === "past") query = query.lt("start_at", nowIso).order("start_at", { ascending: false })
  else query = query.order("start_at", { ascending: false })
  if (status && ["confirmed", "honored", "cancelled", "no_show"].includes(status)) query = query.eq("status", status)
  else if (scope === "upcoming" && !(from && to)) query = query.eq("status", "confirmed")

  const { data, error } = await query.limit(500)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  let list = ((data ?? []) as unknown as ApptRow[]).map(adminAppt)
  if (q) list = list.filter((a) => `${a.name ?? ""} ${a.email} ${a.phone ?? ""}`.toLowerCase().includes(q))
  return NextResponse.json({ appointments: list })
}

/* POST : rendez-vous ajouté par l'équipe (téléphone, passage en boutique…) */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null)
  if (!b) return NextResponse.json({ error: "Requête invalide" }, { status: 400 })
  const services = await loadServices(false)
  const service = services.find((s) => s.id === b.serviceId)
  if (!service) return NextResponse.json({ error: "Choisis une prestation" }, { status: 400 })
  if (!/^\d{4}-\d{2}-\d{2}$/.test(String(b.date)) || !/^\d{2}:\d{2}$/.test(String(b.time))) return NextResponse.json({ error: "Date ou heure invalide" }, { status: 400 })
  const email = String(b.email ?? "").trim().toLowerCase()
  if (!EMAIL_RE.test(email)) return NextResponse.json({ error: "E-mail invalide" }, { status: 400 })

  const start = shopTimeToDate(b.date, b.time)
  const end = new Date(start.getTime() + service.duration_min * 60000)
  const r = await bookAppointment({
    serviceId: service.id,
    start: start.toISOString(),
    end: end.toISOString(),
    email,
    firstName: clean(b.firstName, 60),
    lastName: clean(b.lastName, 60),
    phone: cleanPhoneInput(b.phone),
    productId: Number.isFinite(Number(b.productId)) && b.productId ? Number(b.productId) : null,
    message: clean(b.message, 1000),
    locale: b.locale === "nl" || b.locale === "en" ? b.locale : "fr",
    userId: null,
    source: "admin",
  })
  if ("error" in r) return NextResponse.json({ error: r.error === "slot_full" ? "Ce créneau est déjà complet" : "Enregistrement impossible" }, { status: r.error === "slot_full" ? 409 : 500 })

  // rattacher au compte qui a la même adresse
  const { data: prof } = await supabaseAdmin.from("profiles").select("id").eq("email", email).maybeSingle()
  if (prof?.id) await supabaseAdmin.from("appointments").update({ user_id: prof.id }).eq("id", r.id)

  const appt = await getAppointment({ id: r.id })
  if (appt && b.notify !== false) await apptMail("appointment_confirmed", appt)
  return NextResponse.json({ ok: true, appointment: appt ? adminAppt(appt) : null })
}
