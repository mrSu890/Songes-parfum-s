import { supabaseAdmin } from "@/lib/supabaseAdmin"

/* ====================================================================
   RENDEZ-VOUS : calcul des créneaux libres (heure de Bruxelles)
   - horaires (appointment_hours) : jour de la semaine + début / fin
   - prestations (appointment_services) : durée + places par créneau
   - dates bloquées (appointment_blocks) : vacances, fermetures
   - réglages (site_settings, clé « booking ») : pas des créneaux, délai minimum,
     réservation possible jusqu'à N jours, une seule prestation à la fois en boutique
   ==================================================================== */

export const SHOP_TZ = "Europe/Brussels"

export type BookingSettings = {
  step_min: number // un créneau toutes les N minutes
  min_notice_hours: number // pas de réservation moins de N heures à l'avance
  max_days_ahead: number // réservation possible jusqu'à N jours
  exclusive: boolean // true : une seule prestation à la fois (les autres sont bloquées pendant un rendez-vous)
}

export const DEFAULT_SETTINGS: BookingSettings = { step_min: 30, min_notice_hours: 12, max_days_ahead: 60, exclusive: true }

export type Service = { id: string; name: string; description: string | null; duration_min: number; capacity: number; is_active: boolean; display_order: number }
export type Hours = { id: string; weekday: number; start_time: string; end_time: string; service_id: string | null }
export type Block = { id: string; start_date: string; end_date: string; start_time: string | null; end_time: string | null; reason: string | null }
export type Slot = { start: string; end: string; left: number }
export type DaySlots = { date: string; slots: Slot[] }

/* ---------- fuseau horaire ---------- */

function tzOffsetMin(ts: number, tz = SHOP_TZ): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: tz,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(new Date(ts))
  const g = (t: string) => Number(parts.find((p) => p.type === t)?.value)
  const asUtc = Date.UTC(g("year"), g("month") - 1, g("day"), g("hour") % 24, g("minute"), g("second"))
  return Math.round((asUtc - ts) / 60000)
}

/** « 2027-03-14 » + « 15:30 » à Bruxelles → instant UTC */
export function shopTimeToDate(date: string, time: string): Date {
  const [y, m, d] = date.split("-").map(Number)
  const [hh, mm] = time.split(":").map(Number)
  const guess = Date.UTC(y, m - 1, d, hh, mm)
  let off = tzOffsetMin(guess)
  let ts = guess - off * 60000
  const off2 = tzOffsetMin(ts)
  if (off2 !== off) {
    off = off2
    ts = guess - off * 60000
  }
  return new Date(ts)
}

/** Date (AAAA-MM-JJ) d'un instant, à Bruxelles */
export function shopDate(d: Date | string | number): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d))
}

/** Heure (HH:MM) d'un instant, à Bruxelles */
export function shopTime(d: Date | string | number): string {
  return new Intl.DateTimeFormat("en-GB", { timeZone: SHOP_TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(d))
}

export function addDays(date: string, n: number): string {
  const [y, m, d] = date.split("-").map(Number)
  const t = new Date(Date.UTC(y, m - 1, d + n))
  return t.toISOString().slice(0, 10)
}

const weekdayOf = (date: string) => {
  const [y, m, d] = date.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d)).getUTCDay() // 0 = dimanche
}

const toMin = (t: string) => {
  const [h, m] = t.split(":").map(Number)
  return h * 60 + (m || 0)
}
const fromMin = (n: number) => `${String(Math.floor(n / 60)).padStart(2, "0")}:${String(n % 60).padStart(2, "0")}`

/* ---------- lecture des réglages ---------- */

export async function loadSettings(): Promise<BookingSettings> {
  const { data } = await supabaseAdmin.from("site_settings").select("value").eq("key", "booking").maybeSingle()
  const v = (data?.value ?? {}) as Partial<BookingSettings>
  return {
    step_min: [10, 15, 20, 30, 45, 60, 90, 120].includes(Number(v.step_min)) ? Number(v.step_min) : DEFAULT_SETTINGS.step_min,
    min_notice_hours: Number.isFinite(Number(v.min_notice_hours)) ? Math.max(0, Math.min(240, Number(v.min_notice_hours))) : DEFAULT_SETTINGS.min_notice_hours,
    max_days_ahead: Number.isFinite(Number(v.max_days_ahead)) ? Math.max(1, Math.min(365, Number(v.max_days_ahead))) : DEFAULT_SETTINGS.max_days_ahead,
    exclusive: typeof v.exclusive === "boolean" ? v.exclusive : DEFAULT_SETTINGS.exclusive,
  }
}

export async function loadServices(activeOnly = true): Promise<Service[]> {
  let q = supabaseAdmin.from("appointment_services").select("id, name, description, duration_min, capacity, is_active, display_order").order("display_order", { ascending: true }).order("created_at", { ascending: true })
  if (activeOnly) q = q.eq("is_active", true)
  const { data } = await q
  return (data ?? []) as Service[]
}

/* ---------- calcul des créneaux ---------- */

type Busy = { service_id: string | null; start_at: string; end_at: string }

/** Créneaux libres d'une prestation, du jour « from » pendant « days » jours */
export async function computeSlots(serviceId: string, from: string, days: number, opts: { ignoreId?: string } = {}): Promise<{ service: Service | null; days: DaySlots[]; lastDate: string }> {
  const [settings, services] = await Promise.all([loadSettings(), loadServices(true)])
  const service = services.find((s) => s.id === serviceId) ?? null
  const today = shopDate(Date.now())
  const lastDate = addDays(today, settings.max_days_ahead)
  if (!service) return { service: null, days: [], lastDate }

  const start = from < today ? today : from
  const end = addDays(start, Math.max(1, Math.min(62, days)) - 1)
  const stop = end > lastDate ? lastDate : end
  if (start > stop) return { service, days: [], lastDate }

  const [hoursRes, blocksRes, busyRes] = await Promise.all([
    supabaseAdmin.from("appointment_hours").select("id, weekday, start_time, end_time, service_id"),
    supabaseAdmin.from("appointment_blocks").select("id, start_date, end_date, start_time, end_time, reason").lte("start_date", stop).gte("end_date", start),
    supabaseAdmin
      .from("appointments")
      .select("id, service_id, start_at, end_at")
      .neq("status", "cancelled")
      .lt("start_at", shopTimeToDate(addDays(stop, 1), "00:00").toISOString())
      .gt("end_at", shopTimeToDate(start, "00:00").toISOString()),
  ])
  const hours = ((hoursRes.data ?? []) as Hours[]).filter((h) => !h.service_id || h.service_id === service.id)
  const blocks = (blocksRes.data ?? []) as Block[]
  const busy = ((busyRes.data ?? []) as (Busy & { id: string })[]).filter((b) => b.id !== opts.ignoreId)
  const earliest = Date.now() + settings.min_notice_hours * 3600e3

  const out: DaySlots[] = []
  for (let date = start; date <= stop; date = addDays(date, 1)) {
    const wd = weekdayOf(date)
    const windows = hours.filter((h) => h.weekday === wd)
    const dayBlocks = blocks.filter((b) => b.start_date <= date && b.end_date >= date)
    if (dayBlocks.some((b) => !b.start_time || !b.end_time)) {
      out.push({ date, slots: [] })
      continue
    }
    const seen = new Set<string>()
    const slots: Slot[] = []
    for (const w of windows) {
      const ws = toMin(w.start_time)
      const we = toMin(w.end_time)
      for (let t = ws; t + service.duration_min <= we; t += settings.step_min) {
        const tEnd = t + service.duration_min
        // bloqué sur une partie de la journée
        if (dayBlocks.some((b) => toMin(b.start_time!) < tEnd && toMin(b.end_time!) > t)) continue
        const s = shopTimeToDate(date, fromMin(t))
        const e = new Date(s.getTime() + service.duration_min * 60000)
        if (s.getTime() < earliest) continue
        const key = s.toISOString()
        if (seen.has(key)) continue
        seen.add(key)
        const overlapping = busy.filter((b) => Date.parse(b.start_at) < e.getTime() && Date.parse(b.end_at) > s.getTime())
        // une autre prestation occupe la boutique à ce moment
        if (settings.exclusive && overlapping.some((b) => b.service_id !== service.id)) continue
        const left = service.capacity - overlapping.filter((b) => b.service_id === service.id).length
        if (left <= 0) continue
        slots.push({ start: key, end: e.toISOString(), left })
      }
    }
    slots.sort((a, b) => a.start.localeCompare(b.start))
    out.push({ date, slots })
  }
  return { service, days: out, lastDate }
}

/** Le créneau demandé est-il bien proposé ? (vérifié avant d'enregistrer) */
export async function isSlotOffered(serviceId: string, startIso: string, ignoreId?: string): Promise<{ ok: boolean; service: Service | null; end?: string }> {
  const date = shopDate(startIso)
  const { service, days } = await computeSlots(serviceId, date, 1, { ignoreId })
  const slot = days[0]?.slots.find((s) => s.start === new Date(startIso).toISOString())
  return slot ? { ok: true, service, end: slot.end } : { ok: false, service }
}

/* ---------- enregistrement ---------- */

export type BookInput = {
  serviceId: string
  start: string
  end: string
  email: string
  firstName: string | null
  lastName: string | null
  phone: string | null
  productId: number | null
  message: string | null
  locale: string | null
  userId: string | null
  source?: string
  ignoreId?: string | null
}

export async function bookAppointment(b: BookInput): Promise<{ id: string; token: string } | { error: "slot_full" | "error"; detail?: string }> {
  const settings = await loadSettings()
  const { data, error } = await supabaseAdmin.rpc("book_appointment", {
    p_service: b.serviceId,
    p_start: b.start,
    p_end: b.end,
    p_email: b.email,
    p_first_name: b.firstName,
    p_last_name: b.lastName,
    p_phone: b.phone,
    p_product: b.productId,
    p_message: b.message,
    p_locale: b.locale,
    p_user: b.userId,
    p_source: b.source ?? "web",
    p_ignore: b.ignoreId ?? null,
    p_exclusive: settings.exclusive,
  })
  if (error) {
    if (/slot_full/.test(error.message)) return { error: "slot_full" }
    console.error("book_appointment:", error.message)
    return { error: "error", detail: error.message }
  }
  const row = Array.isArray(data) ? data[0] : data
  if (!row?.id) return { error: "error", detail: "no row" }
  return { id: row.id, token: row.token }
}

/* ---------- champs du formulaire ---------- */

export const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
export const clean = (v: unknown, max: number) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : ""
  return s || null
}
export const cleanPhoneInput = (v: unknown) => {
  const s = typeof v === "string" ? v.replace(/[^\d+()\s.-]/g, "").trim().slice(0, 30) : ""
  return s || null
}
