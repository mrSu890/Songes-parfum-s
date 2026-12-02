import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"
const DAY = 24 * 3600 * 1000

type A = { status: string; start_at: string; email: string | null; service_id: string | null; product_id: number | null; created_at: string; appointment_services: { name: string } | null }

function summarize(rows: A[]) {
  const honored = rows.filter((a) => a.status === "honored").length
  const noShow = rows.filter((a) => a.status === "no_show").length
  const cancelled = rows.filter((a) => a.status === "cancelled").length
  return { total: rows.length, honored, noShow, cancelled, showRate: honored + noShow ? Math.round((honored / (honored + noShow)) * 100) : 0 }
}

/* Analyses : rendez-vous, clients qui reviennent, prestations, parfums demandés, newsletter */
export async function GET(req: Request) {
  const q = Number(new URL(req.url).searchParams.get("days"))
  const days = [7, 30, 90].includes(q) ? q : 30
  const now = Date.now()
  const since = new Date(now - days * DAY).toISOString()
  const prevSince = new Date(now - 2 * days * DAY).toISOString()
  const nowIso = new Date(now).toISOString()

  const [{ data }, subs, older, wish] = await Promise.all([
    supabaseAdmin
      .from("appointments")
      .select("status, start_at, email, service_id, product_id, created_at, appointment_services (name)")
      .gte("start_at", prevSince)
      .lte("start_at", nowIso)
      .limit(20000),
    supabaseAdmin.from("newsletter_subscribers").select("subscribed_at, unsubscribed_at").limit(20000),
    supabaseAdmin.from("appointments").select("email").eq("status", "honored").lt("start_at", since).limit(20000),
    supabaseAdmin.from("wishlist").select("product_id, created_at").gte("created_at", since).limit(20000),
  ])
  const all = (data ?? []) as unknown as A[]
  const cur = all.filter((a) => a.start_at >= since)
  const prev = all.filter((a) => a.start_at < since)

  // clients qui reviennent : parmi les visiteurs de la période, ceux déjà venus avant
  const oldEmails = new Set((older.data ?? []).map((o: any) => String(o.email ?? "").toLowerCase()))
  const visitors = new Set(cur.filter((a) => a.status === "honored").map((a) => String(a.email ?? "").toLowerCase()).filter(Boolean))
  let returning = 0
  visitors.forEach((e) => {
    if (oldEmails.has(e)) returning++
  })

  const byService = new Map<string, number>()
  const byProduct = new Map<number, number>()
  for (const a of cur) {
    const name = a.appointment_services?.name ?? "Autre"
    byService.set(name, (byService.get(name) ?? 0) + 1)
    if (a.product_id) byProduct.set(a.product_id, (byProduct.get(a.product_id) ?? 0) + 1)
  }
  for (const w of (wish.data ?? []) as any[]) byProduct.set(w.product_id, (byProduct.get(w.product_id) ?? 0) + 1)

  const topIds = [...byProduct.entries()].sort((a, b) => b[1] - a[1]).slice(0, 6)
  const names = new Map<number, string>()
  if (topIds.length) {
    const { data: ps } = await supabaseAdmin.from("products").select("id, name").in("id", topIds.map(([id]) => id))
    for (const p of (ps ?? []) as any[]) names.set(p.id, p.name)
  }

  const subRows = (subs.data ?? []) as any[]
  return NextResponse.json({
    days,
    cur: summarize(cur),
    prev: summarize(prev),
    visitors: visitors.size,
    returning,
    services: [...byService.entries()].sort((a, b) => b[1] - a[1]).map(([name, count]) => ({ name, count })),
    products: topIds.map(([id, count]) => ({ id, name: names.get(id) ?? `Parfum #${id}`, count })),
    newSubs: subRows.filter((s) => s.subscribed_at >= since).length,
    lost: subRows.filter((s) => s.unsubscribed_at && s.unsubscribed_at >= since).length,
  })
}
