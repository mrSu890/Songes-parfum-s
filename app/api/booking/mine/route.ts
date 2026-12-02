import { NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabaseServer"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { APPT_COLUMNS, publicAppt, type ApptRow } from "@/lib/appointments"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* Mes rendez-vous (compte connecté) : ceux du compte et ceux pris avec la même adresse e-mail */
export async function GET() {
  const supabase = await supabaseServer()
  const { data } = await supabase.auth.getUser()
  const user = data.user
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })
  const email = (user.email ?? "").toLowerCase()
  const filter = email ? `user_id.eq.${user.id},email.eq.${email}` : `user_id.eq.${user.id}`
  const { data: rows } = await supabaseAdmin.from("appointments").select(APPT_COLUMNS).or(filter).order("start_at", { ascending: false }).limit(50)
  const list = ((rows ?? []) as unknown as ApptRow[]).filter((a) => !(a.status === "cancelled" && /Déplacé/.test(a.staff_note ?? "")))
  return NextResponse.json({ appointments: list.map(publicAppt) })
}
