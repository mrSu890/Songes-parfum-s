import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { loadCustomers } from "@/lib/customers"

/* Outils en LECTURE SEULE donnés à l'assistant : il peut regarder, jamais modifier ni envoyer. */
const DAY = 24 * 3600 * 1000
const TZ = "Europe/Brussels"
const when = (iso: string) =>
  new Date(iso).toLocaleString("fr-BE", { timeZone: TZ, weekday: "short", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" })

export const TOOLS = [
  { name: "appointments_summary", description: "Rendez-vous sur les N derniers jours : total, honorés, annulés, absents, et la période d'avant pour comparer.", input_schema: { type: "object", properties: { days: { type: "integer", minimum: 1, maximum: 365 } }, required: ["days"] } },
  { name: "upcoming_appointments", description: "Prochains rendez-vous (confirmés) avec client, prestation, parfum demandé et message.", input_schema: { type: "object", properties: { limit: { type: "integer", minimum: 1, maximum: 40 } } } },
  { name: "top_perfumes", description: "Parfums les plus demandés : ajoutés aux listes « à essayer » et choisis lors des réservations.", input_schema: { type: "object", properties: {} } },
  { name: "customers", description: "Clients avec nombre de visites, dernière visite, prochain rendez-vous, newsletter. segment : loyal (≥ 2 visites), new (1 visite), risk (plus de visite depuis 4 mois), prospect (jamais venu) ou all.", input_schema: { type: "object", properties: { segment: { type: "string" }, limit: { type: "integer", minimum: 1, maximum: 30 } }, required: ["segment"] } },
] as const

async function apptsBetween(since: string, until?: string) {
  let q = supabaseAdmin.from("appointments").select("status, start_at").gte("start_at", since).limit(10000)
  if (until) q = q.lt("start_at", until)
  return ((await q).data ?? []) as { status: string; start_at: string }[]
}

export async function runTool(name: string, input: any): Promise<unknown> {
  const now = Date.now()
  if (name === "appointments_summary") {
    const d = Math.min(365, Math.max(1, Number(input?.days) || 30))
    const nowIso = new Date(now).toISOString()
    const cur = await apptsBetween(new Date(now - d * DAY).toISOString(), nowIso)
    const prev = await apptsBetween(new Date(now - 2 * d * DAY).toISOString(), new Date(now - d * DAY).toISOString())
    const sum = (r: typeof cur) => ({
      total: r.length,
      honored: r.filter((a) => a.status === "honored").length,
      cancelled: r.filter((a) => a.status === "cancelled").length,
      no_show: r.filter((a) => a.status === "no_show").length,
    })
    return { days: d, current: sum(cur), previous_period: sum(prev) }
  }
  if (name === "upcoming_appointments") {
    const { data } = await supabaseAdmin
      .from("appointments")
      .select("start_at, first_name, last_name, email, phone, message, appointment_services (name), products (name)")
      .eq("status", "confirmed")
      .gte("start_at", new Date(now).toISOString())
      .order("start_at", { ascending: true })
      .limit(Math.min(40, Number(input?.limit) || 15))
    return ((data ?? []) as any[]).map((a) => ({
      when: when(a.start_at),
      client: [a.first_name, a.last_name].filter(Boolean).join(" ") || a.email,
      service: a.appointment_services?.name ?? null,
      perfume: a.products?.name ?? null,
      message: a.message ?? null,
    }))
  }
  if (name === "top_perfumes") {
    const [wish, appts] = await Promise.all([
      supabaseAdmin.from("wishlist").select("product_id").limit(20000),
      supabaseAdmin.from("appointments").select("product_id").not("product_id", "is", null).limit(20000),
    ])
    const by = new Map<number, { tries: number; bookings: number }>()
    for (const w of (wish.data ?? []) as any[]) { const e = by.get(w.product_id) ?? { tries: 0, bookings: 0 }; e.tries++; by.set(w.product_id, e) }
    for (const a of (appts.data ?? []) as any[]) { const e = by.get(a.product_id) ?? { tries: 0, bookings: 0 }; e.bookings++; by.set(a.product_id, e) }
    const top = [...by.entries()].sort((a, b) => b[1].tries + b[1].bookings - (a[1].tries + a[1].bookings)).slice(0, 10)
    const { data } = top.length ? await supabaseAdmin.from("products").select("id, name").in("id", top.map(([i]) => i)) : { data: [] as any[] }
    const names = new Map<number, string>((data ?? []).map((p: any) => [p.id, p.name]))
    return top.map(([id, v]) => ({ perfume: names.get(id) ?? `#${id}`, in_try_lists: v.tries, booked_for: v.bookings }))
  }
  if (name === "customers") {
    const seg = String(input?.segment || "all")
    const all = await loadCustomers()
    return all
      .filter((c) => seg === "all" || c.segment === seg)
      .slice(0, Math.min(30, Number(input?.limit) || 10))
      .map((c) => ({
        name: c.name,
        email: c.email,
        segment: c.segment,
        visits: c.visits,
        last_visit: c.lastVisitAt ? when(c.lastVisitAt) : null,
        next_appointment: c.nextAppointmentAt ? when(c.nextAppointmentAt) : null,
        try_list: c.tryCount,
        newsletter: c.subscribed,
      }))
  }
  return { error: "outil inconnu" }
}
