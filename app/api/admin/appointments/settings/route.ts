import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { loadServices, loadSettings, shopDate } from "@/lib/booking"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const TIME = /^\d{2}:\d{2}(:\d{2})?$/
const DATE = /^\d{4}-\d{2}-\d{2}$/
const fail = (m: string, s = 400) => NextResponse.json({ error: m }, { status: s })

/* Réglages des rendez-vous : prestations, horaires, dates bloquées, réglages généraux */
export async function GET() {
  const [services, settings, hours, blocks] = await Promise.all([
    loadServices(false),
    loadSettings(),
    supabaseAdmin.from("appointment_hours").select("id, weekday, start_time, end_time, service_id").order("weekday").order("start_time"),
    supabaseAdmin.from("appointment_blocks").select("id, start_date, end_date, start_time, end_time, reason").gte("end_date", shopDate(Date.now())).order("start_date"),
  ])
  return NextResponse.json({ services, settings, hours: hours.data ?? [], blocks: blocks.data ?? [] })
}

/* PUT { settings?, services?, hours? } : chaque partie envoyée remplace l'ancienne */
export async function PUT(req: Request) {
  const b = await req.json().catch(() => null)
  if (!b) return fail("Requête invalide")

  if (b.settings) {
    const s = b.settings
    const value = {
      step_min: Number(s.step_min) || 30,
      min_notice_hours: Math.max(0, Number(s.min_notice_hours) || 0),
      max_days_ahead: Math.max(1, Number(s.max_days_ahead) || 60),
      exclusive: !!s.exclusive,
    }
    const { error } = await supabaseAdmin.from("site_settings").upsert({ key: "booking", value, updated_at: new Date().toISOString() }, { onConflict: "key" })
    if (error) return fail(error.message, 500)
  }

  if (Array.isArray(b.services)) {
    const keep: string[] = []
    for (const [i, s] of (b.services as any[]).entries()) {
      const name = String(s.name ?? "").trim().slice(0, 80)
      if (!name) return fail("Chaque prestation doit avoir un nom")
      const row = {
        name,
        description: String(s.description ?? "").trim().slice(0, 300) || null,
        duration_min: Math.max(5, Math.min(600, Math.round(Number(s.duration_min) || 45))),
        capacity: Math.max(1, Math.min(100, Math.round(Number(s.capacity) || 1))),
        is_active: s.is_active !== false,
        display_order: i,
      }
      if (s.id) {
        const { error } = await supabaseAdmin.from("appointment_services").update(row).eq("id", s.id)
        if (error) return fail(error.message, 500)
        keep.push(s.id)
      } else {
        const { data, error } = await supabaseAdmin.from("appointment_services").insert(row).select("id").single()
        if (error || !data) return fail(error?.message ?? "Création impossible", 500)
        keep.push(data.id)
      }
    }
    // prestations retirées : supprimées si elles n'ont aucun rendez-vous, sinon simplement désactivées
    const { data: all } = await supabaseAdmin.from("appointment_services").select("id")
    for (const s of (all ?? []) as { id: string }[]) {
      if (keep.includes(s.id)) continue
      const { count } = await supabaseAdmin.from("appointments").select("id", { count: "exact", head: true }).eq("service_id", s.id)
      if (count) await supabaseAdmin.from("appointment_services").update({ is_active: false }).eq("id", s.id)
      else await supabaseAdmin.from("appointment_services").delete().eq("id", s.id)
    }
  }

  if (Array.isArray(b.hours)) {
    const rows = (b.hours as any[]).map((h) => ({
      weekday: Number(h.weekday),
      start_time: String(h.start_time).slice(0, 5),
      end_time: String(h.end_time).slice(0, 5),
      service_id: h.service_id || null,
    }))
    for (const h of rows) {
      if (!(h.weekday >= 0 && h.weekday <= 6) || !TIME.test(h.start_time) || !TIME.test(h.end_time) || h.end_time <= h.start_time) {
        return fail("Un horaire est invalide (l'heure de fin doit être après l'heure de début)")
      }
    }
    const { error: delErr } = await supabaseAdmin.from("appointment_hours").delete().gte("weekday", 0)
    if (delErr) return fail(delErr.message, 500)
    if (rows.length) {
      const { error } = await supabaseAdmin.from("appointment_hours").insert(rows)
      if (error) return fail(error.message, 500)
    }
  }

  return NextResponse.json({ ok: true })
}

/* POST : bloquer des dates { start_date, end_date, start_time?, end_time?, reason? } */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null)
  if (!b || !DATE.test(String(b.start_date)) || !DATE.test(String(b.end_date || b.start_date))) return fail("Dates invalides")
  const end_date = b.end_date || b.start_date
  if (end_date < b.start_date) return fail("La date de fin doit être après la date de début")
  const partial = TIME.test(String(b.start_time ?? "")) && TIME.test(String(b.end_time ?? ""))
  if (partial && String(b.end_time) <= String(b.start_time)) return fail("L'heure de fin doit être après l'heure de début")
  const { data, error } = await supabaseAdmin
    .from("appointment_blocks")
    .insert({
      start_date: b.start_date,
      end_date,
      start_time: partial ? b.start_time : null,
      end_time: partial ? b.end_time : null,
      reason: String(b.reason ?? "").trim().slice(0, 120) || null,
    })
    .select("id, start_date, end_date, start_time, end_time, reason")
    .single()
  if (error) return fail(error.message, 500)
  return NextResponse.json({ ok: true, block: data })
}

/* DELETE { id } : débloquer */
export async function DELETE(req: Request) {
  const b = await req.json().catch(() => null)
  if (!b?.id) return fail("id manquant")
  const { error } = await supabaseAdmin.from("appointment_blocks").delete().eq("id", b.id)
  if (error) return fail(error.message, 500)
  return NextResponse.json({ ok: true })
}
