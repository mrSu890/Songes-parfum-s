import { supabaseAdmin } from "@/lib/supabaseAdmin"

/* ====================================================================
   CLIENTS : une personne = une adresse e-mail, regroupée depuis
   les comptes, les rendez-vous, la newsletter et la liste « à essayer ».

   Groupes (segments) :
   - loyal    : fidèles (au moins 2 visites honorées)
   - new      : venus une fois, il y a moins de 4 mois
   - risk     : à relancer (dernière visite il y a plus de 4 mois)
   - prospect : jamais venus en boutique (compte ou newsletter seulement)
   ==================================================================== */

export type Segment = "loyal" | "new" | "risk" | "prospect"

export type CustomerAppointment = {
  id: string
  start_at: string
  status: string
  service: string | null
  product: string | null
}

export type Customer = {
  email: string
  name: string | null
  first_name: string | null
  phone: string | null
  userId: string | null
  hasAccount: boolean
  subscribed: boolean
  appointments: CustomerAppointment[]
  visits: number
  noShows: number
  lastVisitAt: string | null
  nextAppointmentAt: string | null
  tryCount: number
  firstSeen: string | null
  segment: Segment
}

const DAY = 24 * 3600 * 1000
const RISK_DAYS = 120

export const SEGMENT_LABEL: Record<Segment, string> = {
  loyal: "Fidèles",
  new: "Venus une fois",
  risk: "À relancer",
  prospect: "Jamais venus",
}

export async function loadCustomers(): Promise<Customer[]> {
  const [profilesRes, apptRes, subsRes, wishRes] = await Promise.all([
    supabaseAdmin.from("profiles").select("id, email, first_name, last_name, phone, role, created_at").limit(10000),
    supabaseAdmin
      .from("appointments")
      .select("id, email, first_name, last_name, phone, user_id, start_at, status, created_at, appointment_services (name), products (name)")
      .order("start_at", { ascending: false })
      .limit(20000),
    supabaseAdmin.from("newsletter_subscribers").select("email, unsubscribed_at, created_at").limit(10000),
    supabaseAdmin.from("wishlist").select("user_id").limit(50000),
  ])

  const map = new Map<string, Customer>()
  const get = (raw: string) => {
    const email = raw.trim().toLowerCase()
    let c = map.get(email)
    if (!c) {
      c = {
        email,
        name: null,
        first_name: null,
        phone: null,
        userId: null,
        hasAccount: false,
        subscribed: false,
        appointments: [],
        visits: 0,
        noShows: 0,
        lastVisitAt: null,
        nextAppointmentAt: null,
        tryCount: 0,
        firstSeen: null,
        segment: "prospect",
      }
      map.set(email, c)
    }
    return c
  }
  const seen = (c: Customer, d?: string | null) => {
    if (d && (!c.firstSeen || d < c.firstSeen)) c.firstSeen = d
  }
  const fullName = (f?: string | null, l?: string | null) => [f, l].filter(Boolean).join(" ").trim() || null

  const tryByUser = new Map<string, number>()
  for (const w of (wishRes.data ?? []) as { user_id: string }[]) tryByUser.set(w.user_id, (tryByUser.get(w.user_id) ?? 0) + 1)

  for (const p of (profilesRes.data ?? []) as any[]) {
    if (!p.email) continue
    // l'équipe n'apparaît pas dans les clients
    if (p.role && p.role !== "user") continue
    const c = get(p.email)
    c.hasAccount = true
    c.userId = p.id
    c.first_name = p.first_name ?? c.first_name
    c.name = fullName(p.first_name, p.last_name) ?? c.name
    c.phone = p.phone ?? c.phone
    c.tryCount = tryByUser.get(p.id) ?? 0
    seen(c, p.created_at)
  }

  for (const s of (subsRes.data ?? []) as any[]) {
    if (!s.email) continue
    const c = get(s.email)
    c.subscribed = !s.unsubscribed_at
    seen(c, s.created_at)
  }

  const now = Date.now()
  for (const a of (apptRes.data ?? []) as any[]) {
    if (!a.email) continue
    const c = get(a.email)
    c.first_name = c.first_name ?? a.first_name ?? null
    c.name = c.name ?? fullName(a.first_name, a.last_name)
    c.phone = c.phone ?? a.phone ?? null
    if (!c.userId && a.user_id) c.userId = a.user_id
    c.appointments.push({
      id: a.id,
      start_at: a.start_at,
      status: a.status,
      service: a.appointment_services?.name ?? null,
      product: a.products?.name ?? null,
    })
    seen(c, a.created_at)
    if (a.status === "honored") {
      c.visits += 1
      if (!c.lastVisitAt || a.start_at > c.lastVisitAt) c.lastVisitAt = a.start_at
    }
    if (a.status === "no_show") c.noShows += 1
    if (a.status === "confirmed" && Date.parse(a.start_at) > now) {
      if (!c.nextAppointmentAt || a.start_at < c.nextAppointmentAt) c.nextAppointmentAt = a.start_at
    }
  }

  for (const c of map.values()) {
    if (c.visits === 0) c.segment = "prospect"
    else if (c.lastVisitAt && now - Date.parse(c.lastVisitAt) > RISK_DAYS * DAY && !c.nextAppointmentAt) c.segment = "risk"
    else if (c.visits >= 2) c.segment = "loyal"
    else c.segment = "new"
  }

  return [...map.values()].sort((a, b) =>
    (b.nextAppointmentAt ?? b.lastVisitAt ?? b.firstSeen ?? "").localeCompare(a.nextAppointmentAt ?? a.lastVisitAt ?? a.firstSeen ?? "")
  )
}
