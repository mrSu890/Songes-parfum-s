/* Outils partagés des pages Agenda / Rendez-vous de l'admin */

export type AdminAppt = {
  id: string
  start_at: string
  end_at: string
  status: "confirmed" | "honored" | "cancelled" | "no_show"
  name: string | null
  first_name: string | null
  last_name: string | null
  email: string
  phone: string | null
  service: string | null
  service_id: string | null
  product: string | null
  product_id: number | null
  message: string | null
  staff_note: string | null
  source: string
  created_at: string
}

export const TZ = "Europe/Brussels"
export const hhmm = (iso: string) => new Date(iso).toLocaleTimeString("fr-BE", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })
export const dayLong = (iso: string) => new Date(iso).toLocaleDateString("fr-BE", { timeZone: TZ, weekday: "long", day: "numeric", month: "long" })
export const dayShort = (iso: string) => new Date(iso).toLocaleDateString("fr-BE", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" })
export const brusselsDate = (d: Date | string | number) =>
  new Intl.DateTimeFormat("en-CA", { timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(d))
export const brusselsTime = (d: Date | string | number) =>
  new Intl.DateTimeFormat("en-GB", { timeZone: TZ, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(new Date(d))
export const addDays = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}
/** minuit à Bruxelles d'une date, en instant ISO (≈ heure d'hiver/été gérée par le serveur à ±1 h près : on élargit la fenêtre) */
export const dayRange = (date: string, days = 1) => {
  const from = new Date(`${date}T00:00:00Z`).getTime() - 3 * 3600e3
  const to = new Date(`${addDays(date, days)}T00:00:00Z`).getTime() + 3 * 3600e3
  return { from: new Date(from).toISOString(), to: new Date(to).toISOString() }
}
/** lundi de la semaine d'une date */
export const mondayOf = (date: string) => {
  const [y, m, d] = date.split("-").map(Number)
  const wd = new Date(Date.UTC(y, m - 1, d)).getUTCDay()
  return addDays(date, wd === 0 ? -6 : 1 - wd)
}
