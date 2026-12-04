/* Envoi via Resend (variables Vercel : RESEND_API_KEY, NEWSLETTER_FROM ex. « Songes parfumés <bonjour@ton-domaine.be> », MAIL_FROM facultatif pour les mails de rendez-vous) */

export type Mail = {
  from: string
  to: string[]
  subject: string
  html: string
  text: string
  reply_to?: string
  headers?: Record<string, string>
}

export const resendReady = () => !!process.env.RESEND_API_KEY && !!process.env.NEWSLETTER_FROM

const FALLBACK_FROM = "Songes parfumés <onboarding@resend.dev>"

/** Nettoie l'expéditeur collé dans Vercel (guillemets, chevrons « typographiques » du téléphone, espaces…)
 *  et le remet au format accepté par Resend : « Nom <adresse@domaine> » */
export function cleanFrom(raw: string | undefined) {
  let v = String(raw ?? "")
    .normalize("NFC")
    .replace(/[\u00a0\u2000-\u200b\u202f]/g, " ")
    .replace(/[‹〈＜]/g, "<")
    .replace(/[›〉＞]/g, ">")
    .trim()
    .replace(/^["'“”«»\s]+|["'“”«»\s]+$/g, "")
  const email = v.match(/[^\s<>"'“”«»]+@[^\s<>"'“”«»]+\.[^\s<>"'“”«»]+/)?.[0]
  if (!email) return FALLBACK_FROM
  const name = v.split("<")[0].replace(email, "").replace(/["'“”«»<>]/g, "").trim()
  return name ? `${name} <${email}>` : email
}

/** Message d'erreur Resend → phrase claire en français */
function explain(status: number, body: string) {
  let msg = body
  try {
    msg = JSON.parse(body)?.message ?? body
  } catch {}
  if (/only send testing emails to your own email/i.test(msg))
    return "Sans nom de domaine validé dans Resend, les mails ne peuvent partir que vers l'adresse e-mail de ton compte Resend. Fais le test vers cette adresse-là."
  if (/domain is not verified|verify a domain/i.test(msg))
    return "Le domaine de l'adresse d'envoi n'est pas validé dans Resend. Utilise « Songes parfumés <onboarding@resend.dev> » ou valide ton domaine dans Resend."
  if (/api key is invalid|invalid api key|missing api key/i.test(msg) || status === 401)
    return "La clé Resend (RESEND_API_KEY dans Vercel) est incorrecte ou absente."
  if (/from/i.test(msg) && status === 422) return "L'adresse d'envoi (NEWSLETTER_FROM dans Vercel) n'est pas au bon format."
  return msg || `Resend ${status}`
}

export async function resendBatch(mails: Mail[]) {
  const res = await fetch("https://api.resend.com/emails/batch", {
    method: "POST",
    headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, "Content-Type": "application/json" },
    body: JSON.stringify(mails.map((m) => ({ ...m, from: cleanFrom(m.from) }))),
  })
  if (!res.ok) throw new Error(explain(res.status, await res.text().catch(() => "")))
}

export async function resendOne(mail: Mail) {
  await resendBatch([mail])
}
