import { BUSINESS } from "@/lib/business"
import { SITE_URL } from "@/lib/emailBlocks"
import type { Lang, Vars } from "@/lib/emailScenarios"

/* Variables des mails de rendez-vous ({date}, {heure}, {prestation}, {adresse}, {lien}) */

export const SHOP_TZ = "Europe/Brussels"

export type ApptForMail = {
  start_at: string
  first_name?: string | null
  token?: string | null
  locale?: string | null
  service_name?: string | null
  product_name?: string | null
}

export const mailLang = (locale?: string | null): Lang => (String(locale ?? "fr").startsWith("en") ? "en" : "fr")

export function shopAddress(): string {
  if (!BUSINESS.street) return `${BUSINESS.name}, ${BUSINESS.city}`
  return `${BUSINESS.name}, ${BUSINESS.street}, ${BUSINESS.postalCode} ${BUSINESS.city}`
}

export const manageUrl = (token?: string | null) => (token ? `${SITE_URL}/rendez-vous/gerer/${token}` : `${SITE_URL}/rendez-vous`)

export function apptVars(a: ApptForMail): Vars {
  const loc = String(a.locale ?? "fr").startsWith("nl") ? "nl-BE" : String(a.locale ?? "fr").startsWith("en") ? "en-GB" : "fr-BE"
  const d = new Date(a.start_at)
  const date = new Intl.DateTimeFormat(loc, { timeZone: SHOP_TZ, weekday: "long", day: "numeric", month: "long" }).format(d)
  const heure = new Intl.DateTimeFormat(loc, { timeZone: SHOP_TZ, hour: "2-digit", minute: "2-digit" }).format(d)
  return {
    prenom: String(a.first_name ?? "").trim(),
    date,
    heure,
    prestation: a.service_name ?? "",
    parfum: a.product_name ?? "",
    adresse: shopAddress(),
    lien: manageUrl(a.token),
    url: manageUrl(a.token),
  }
}
