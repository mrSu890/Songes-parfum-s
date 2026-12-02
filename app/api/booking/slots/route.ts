import { NextResponse } from "next/server"
import { computeSlots, shopDate } from "@/lib/booking"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* GET /api/booking/slots?service=…&from=AAAA-MM-JJ&days=14[&ignore=token-id] : créneaux libres */
export async function GET(req: Request) {
  const u = new URL(req.url)
  const service = u.searchParams.get("service") ?? ""
  const fromRaw = u.searchParams.get("from") ?? ""
  const from = /^\d{4}-\d{2}-\d{2}$/.test(fromRaw) ? fromRaw : shopDate(Date.now())
  const days = Math.max(1, Math.min(31, Number(u.searchParams.get("days")) || 14))
  if (!service) return NextResponse.json({ error: "service" }, { status: 400 })
  const r = await computeSlots(service, from, days, { ignoreId: u.searchParams.get("ignore") ?? undefined })
  if (!r.service) return NextResponse.json({ error: "service" }, { status: 404 })
  return NextResponse.json({ days: r.days, lastDate: r.lastDate }, { headers: { "Cache-Control": "no-store" } })
}
