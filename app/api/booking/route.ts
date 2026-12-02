import { NextResponse } from "next/server"
import { localize } from "@/lib/translate"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { supabaseServer } from "@/lib/supabaseServer"
import { EMAIL_RE, bookAppointment, clean, cleanPhoneInput, isSlotOffered, loadServices } from "@/lib/booking"
import { apptMail, getAppointment, publicAppt } from "@/lib/appointments"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* GET : les prestations qu'on peut réserver */
export async function GET() {
  const services = await loadServices(true)
  return NextResponse.json(
    await localize({ services: services.map(({ id, name, description, duration_min, capacity }) => ({ id, name, description, duration_min, capacity })) })
  )
}

/* POST : réserver un créneau (avec ou sans compte) */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null)
  if (!b || typeof b !== "object") return NextResponse.json({ error: "invalid" }, { status: 400 })
  // piège à robots : ce champ caché doit rester vide
  if (typeof b.website === "string" && b.website.trim()) return NextResponse.json({ ok: true })

  const serviceId = typeof b.serviceId === "string" ? b.serviceId : ""
  const start = typeof b.start === "string" ? b.start : ""
  const email = typeof b.email === "string" ? b.email.trim().toLowerCase() : ""
  const firstName = clean(b.firstName, 60)
  const lastName = clean(b.lastName, 60)
  const phone = cleanPhoneInput(b.phone)
  const message = clean(b.message, 1000)
  const locale = typeof b.locale === "string" ? b.locale.slice(0, 5) : "fr"

  if (!serviceId || !start || Number.isNaN(Date.parse(start))) return NextResponse.json({ error: "invalid" }, { status: 400 })
  if (!email || email.length > 254 || !EMAIL_RE.test(email)) return NextResponse.json({ error: "email" }, { status: 400 })
  if (!firstName) return NextResponse.json({ error: "name" }, { status: 400 })

  // le créneau est-il toujours proposé ?
  const offered = await isSlotOffered(serviceId, start)
  if (!offered.ok || !offered.end) return NextResponse.json({ error: "slot_full" }, { status: 409 })

  // parfum choisi (facultatif)
  let productId: number | null = null
  if (typeof b.productSlug === "string" && b.productSlug) {
    const { data } = await supabaseAdmin.from("products").select("id").eq("slug", b.productSlug).maybeSingle()
    productId = data?.id ?? null
  }

  // compte connecté : le rendez-vous est rattaché au compte
  let userId: string | null = null
  try {
    const supabase = await supabaseServer()
    const { data } = await supabase.auth.getUser()
    userId = data.user?.id ?? null
  } catch {}

  const r = await bookAppointment({
    serviceId,
    start: new Date(start).toISOString(),
    end: offered.end,
    email,
    firstName,
    lastName,
    phone,
    productId,
    message,
    locale,
    userId,
  })
  if ("error" in r) return NextResponse.json({ error: r.error }, { status: r.error === "slot_full" ? 409 : 500 })

  const appt = await getAppointment({ id: r.id })
  if (appt) await apptMail("appointment_confirmed", appt)
  return NextResponse.json({ ok: true, appointment: appt ? publicAppt(appt) : { id: r.id, token: r.token } })
}
