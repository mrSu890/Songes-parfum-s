import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"

const TZ = "Europe/Brussels"
const DAY = 24 * 3600 * 1000
// Jour (AAAA-MM-JJ) d'une date, à l'heure de Bruxelles
const dayKey = (d: Date | string) => new Date(d).toLocaleDateString("en-CA", { timeZone: TZ })

/* Chiffres du tableau de bord : rendez-vous, clients, parfums demandés */
export async function GET() {
  const now = Date.now()
  const since30 = new Date(now - 30 * DAY).toISOString()
  const in7 = new Date(now + 7 * DAY).toISOString()
  const today = dayKey(new Date(now))

  const [pastRes, nextRes, productsRes, profilesRes, subsRes, wishRes] = await Promise.all([
    supabaseAdmin.from("appointments").select("status, start_at").gte("start_at", since30).lte("start_at", new Date(now).toISOString()).limit(10000),
    supabaseAdmin
      .from("appointments")
      .select("id, start_at, end_at, status, first_name, last_name, email, appointment_services (name), products (name)")
      .eq("status", "confirmed")
      .gte("start_at", new Date(now - 3 * 3600e3).toISOString())
      .lte("start_at", in7)
      .order("start_at", { ascending: true })
      .limit(200),
    supabaseAdmin.from("products").select("id", { count: "exact", head: true }).eq("is_hidden", false),
    supabaseAdmin.from("profiles").select("id", { count: "exact", head: true }).gte("created_at", since30),
    supabaseAdmin.from("newsletter_subscribers").select("id", { count: "exact", head: true }).is("unsubscribed_at", null),
    supabaseAdmin.from("wishlist").select("product_id").limit(20000),
  ])

  // 30 derniers jours : une case par jour
  const days: { date: string; count: number }[] = []
  const idx = new Map<string, number>()
  for (let i = 29; i >= 0; i--) {
    const k = dayKey(new Date(now - i * DAY))
    idx.set(k, days.length)
    days.push({ date: k, count: 0 })
  }
  let honored30 = 0
  let noShow30 = 0
  let cancelled30 = 0
  for (const a of (pastRes.data ?? []) as { status: string; start_at: string }[]) {
    if (a.status === "honored") honored30++
    if (a.status === "no_show") noShow30++
    if (a.status === "cancelled") cancelled30++
    if (a.status === "honored" || a.status === "no_show" || a.status === "confirmed") {
      const i = idx.get(dayKey(a.start_at))
      if (i !== undefined) days[i].count++
    }
  }

  const upcoming = ((nextRes.data ?? []) as any[]).map((a) => ({
    id: a.id,
    start_at: a.start_at,
    end_at: a.end_at,
    status: a.status,
    name: [a.first_name, a.last_name].filter(Boolean).join(" ") || a.email,
    service: a.appointment_services?.name ?? null,
    product: a.products?.name ?? null,
  }))
  const todayList = upcoming.filter((a) => dayKey(a.start_at) === today)

  // parfums les plus ajoutés aux listes « à essayer »
  const tries = new Map<number, number>()
  for (const w of (wishRes.data ?? []) as { product_id: number }[]) tries.set(w.product_id, (tries.get(w.product_id) ?? 0) + 1)
  const topIds = [...tries.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5)
  let topPerfumes: { productId: number; name: string; image: string | null; count: number }[] = []
  if (topIds.length) {
    const { data } = await supabaseAdmin.from("products").select("id, name, product_images(url, display_order)").in("id", topIds.map(([id]) => id))
    const by = new Map((data ?? []).map((p: any) => [Number(p.id), p]))
    topPerfumes = topIds.map(([id, count]) => {
      const p: any = by.get(id)
      const img = [...(p?.product_images ?? [])].sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))[0]?.url ?? null
      return { productId: id, name: p?.name ?? `Parfum #${id}`, image: img, count }
    })
  }

  const done = honored30 + noShow30
  return NextResponse.json({
    today: todayList,
    upcoming: upcoming.filter((a) => dayKey(a.start_at) !== today).slice(0, 8),
    next7: upcoming.length,
    honored30,
    noShow30,
    cancelled30,
    showRate: done > 0 ? Math.round((honored30 / done) * 100) : null,
    perfumes: productsRes.count ?? 0,
    newAccounts30: profilesRes.count ?? 0,
    subscribers: subsRes.count ?? 0,
    topPerfumes,
    days,
  })
}
