import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { BUSINESS } from "@/lib/business"
import { FOOTER, stripKeep, renderDoc, renderText, SITE_URL, type Block } from "@/lib/emailBlocks"
import { baseLocale, isTranslated, translateDeep } from "@/lib/mailTranslate"
import { resendBatch, resendReady, type Mail } from "@/lib/resend"

/* ====================================================================
   SCÉNARIOS D'E-MAILS — SONGES PARFUMÉS
   auto      : part tout seul quand l'événement arrive (interrupteur dans l'admin)
   situation : tu l'envoies toi-même aux clients concernés
   campaign  : une campagne, préparée dans l'éditeur Newsletter
   Variables : {prenom} {date} {heure} {prestation} {parfum} {adresse} {lien}
   ==================================================================== */

export type Lang = "fr" | "en"
export type Copy = { subject: string; eyebrow: string; title: string; body: string; cta: string; url: string; blocks?: Block[] }
export type Scenario = {
  id: string
  kind: "auto" | "situation" | "campaign" | "soon"
  label: string
  when: string // « quand ça part » en une phrase
  defaultOff?: boolean // automatique mais éteint tant que tu ne l'actives pas
  copy: Record<Lang, Copy>
}

const home = SITE_URL
const c = (fr: Omit<Copy, "url"> & { url?: string }, en: Omit<Copy, "url"> & { url?: string }): Record<Lang, Copy> => ({
  fr: { url: home, ...fr },
  en: { url: home, ...en },
})

export const SCENARIOS: Scenario[] = [
  {
    id: "welcome", kind: "auto", label: "Bienvenue", when: "À chaque nouvelle inscription (compte ou newsletter)",
    copy: c(
      { subject: "Bienvenue chez Songes parfumés", eyebrow: "Bienvenue", title: "Ravis de vous compter parmi nous.", body: "Bonjour {prenom},\n\nMerci de nous avoir rejoints. Vous serez parmi les premiers informés de nos nouveaux parfums, ateliers et événements en boutique.\n\nEnvie d'être conseillé·e ? Réservez un moment avec nous.", cta: "Prendre rendez-vous", url: `${home}/rendez-vous` },
      { subject: "Welcome to Songes parfumés", eyebrow: "Welcome", title: "Delighted to have you with us.", body: "Hello {prenom},\n\nThank you for joining us. You'll be among the first to hear about our new perfumes, workshops and in-store events.\n\nWould you like some advice? Book a moment with us.", cta: "Book an appointment", url: `${home}/rendez-vous` }
    ),
  },
  {
    id: "appointment_confirmed", kind: "auto", label: "Confirmation de rendez-vous", when: "Dès qu'un client réserve un créneau",
    copy: c(
      { subject: "Votre rendez-vous du {date} est confirmé", eyebrow: "Rendez-vous confirmé", title: "À très bientôt, {prenom}.", body: "Votre rendez-vous est confirmé :\n\n{prestation}\nLe {date} à {heure}\n{adresse}\n\nUn empêchement ? Vous pouvez annuler ou déplacer votre rendez-vous avec le bouton ci-dessous.", cta: "Gérer mon rendez-vous" },
      { subject: "Your appointment on {date} is confirmed", eyebrow: "Appointment confirmed", title: "See you soon, {prenom}.", body: "Your appointment is confirmed:\n\n{prestation}\nOn {date} at {heure}\n{adresse}\n\nCan't make it? You can cancel or reschedule with the button below.", cta: "Manage my appointment" }
    ),
  },
  {
    id: "appointment_reminder", kind: "auto", label: "Rappel la veille", when: "La veille du rendez-vous",
    copy: c(
      { subject: "Rappel : votre rendez-vous demain à {heure}", eyebrow: "Rappel", title: "On vous attend demain.", body: "Bonjour {prenom},\n\nPetit rappel de votre rendez-vous :\n\n{prestation}\nLe {date} à {heure}\n{adresse}\n\nUn conseil : évitez de vous parfumer avant de venir, votre peau sera plus libre pour les essais.", cta: "Gérer mon rendez-vous" },
      { subject: "Reminder: your appointment tomorrow at {heure}", eyebrow: "Reminder", title: "We look forward to seeing you tomorrow.", body: "Hello {prenom},\n\nA quick reminder of your appointment:\n\n{prestation}\nOn {date} at {heure}\n{adresse}\n\nA tip: avoid wearing perfume before you come, your skin will be freer for the tests.", cta: "Manage my appointment" }
    ),
  },
  {
    id: "appointment_followup", kind: "auto", label: "Après la visite", when: "Le lendemain d'un rendez-vous marqué « honoré »",
    copy: c(
      { subject: "Merci pour votre visite, {prenom}", eyebrow: "Merci", title: "Ce fut un plaisir.", body: "Bonjour {prenom},\n\nMerci d'être venu·e nous rendre visite. Nous espérons que ce moment vous a plu.\n\nVotre avis compte beaucoup pour nous : quelques mots suffisent.", cta: "Donner mon avis" },
      { subject: "Thank you for your visit, {prenom}", eyebrow: "Thank you", title: "It was a pleasure.", body: "Hello {prenom},\n\nThank you for visiting us. We hope you enjoyed it.\n\nYour opinion means a lot to us: a few words are enough.", cta: "Leave a review" }
    ),
  },
  {
    id: "appointment_cancelled", kind: "auto", label: "Rendez-vous annulé", when: "Quand un rendez-vous est annulé (par le client ou par toi)",
    copy: c(
      { subject: "Votre rendez-vous du {date} est annulé", eyebrow: "Annulation", title: "Votre rendez-vous est annulé.", body: "Bonjour {prenom},\n\nVotre rendez-vous du {date} à {heure} ({prestation}) est bien annulé.\n\nNous serions ravis de vous accueillir à un autre moment.", cta: "Choisir un autre créneau", url: `${home}/rendez-vous` },
      { subject: "Your appointment on {date} is cancelled", eyebrow: "Cancellation", title: "Your appointment is cancelled.", body: "Hello {prenom},\n\nYour appointment on {date} at {heure} ({prestation}) has been cancelled.\n\nWe would be delighted to welcome you another time.", cta: "Choose another slot", url: `${home}/rendez-vous` }
    ),
  },
  {
    id: "winback", kind: "auto", defaultOff: true, label: "Client inactif", when: "Chaque jour, aux clients sans visite depuis 4 mois (au plus une fois tous les 6 mois)",
    copy: c(
      { subject: "Cela fait un moment, {prenom}", eyebrow: "On pense à vous", title: "Vous nous manquez.", body: "Bonjour {prenom},\n\nDe nouveaux parfums sont arrivés en boutique depuis votre dernière visite. Venez les découvrir, nous vous préparons une sélection.", cta: "Prendre rendez-vous", url: `${home}/rendez-vous` },
      { subject: "It's been a while, {prenom}", eyebrow: "Thinking of you", title: "We miss you.", body: "Hello {prenom},\n\nNew perfumes have arrived in store since your last visit. Come and discover them, we'll prepare a selection for you.", cta: "Book an appointment", url: `${home}/rendez-vous` }
    ),
  },
  {
    id: "shop_closed", kind: "situation", label: "Fermeture exceptionnelle", when: "Prévenir d'une fermeture (vacances, inventaire…)",
    copy: c(
      { subject: "Fermeture exceptionnelle de la boutique", eyebrow: "Information", title: "La boutique fait une pause.", body: "Bonjour {prenom},\n\nLa boutique sera exceptionnellement fermée du … au …. Nous serons ravis de vous retrouver à notre retour.", cta: "Prendre rendez-vous", url: `${home}/rendez-vous` },
      { subject: "The shop will be closed", eyebrow: "Information", title: "The shop is taking a break.", body: "Hello {prenom},\n\nThe shop will be closed from … to …. We look forward to seeing you when we're back.", cta: "Book an appointment", url: `${home}/rendez-vous` }
    ),
  },
  {
    id: "apology", kind: "situation", label: "Excuses / rendez-vous à déplacer", when: "Quand tu dois déplacer ou annuler de ton côté",
    copy: c(
      { subject: "Toutes nos excuses", eyebrow: "Excuses", title: "Nous sommes désolés.", body: "Bonjour {prenom},\n\nUn imprévu nous oblige à modifier votre rendez-vous. Choisissez un nouveau créneau qui vous convient : nous vous accueillerons avec plaisir.", cta: "Choisir un créneau", url: `${home}/rendez-vous` },
      { subject: "Our apologies", eyebrow: "Apologies", title: "We're sorry.", body: "Hello {prenom},\n\nSomething unexpected requires us to change your appointment. Please choose a new slot that suits you: we'll be happy to welcome you.", cta: "Choose a slot", url: `${home}/rendez-vous` }
    ),
  },
  {
    id: "bug", kind: "situation", label: "Problème technique", when: "Quand le site a eu un souci qui a pu les gêner",
    copy: c(
      { subject: "Un souci technique, désolés", eyebrow: "Information", title: "Un problème sur le site.", body: "Bonjour,\n\nNotre site a rencontré un problème technique qui a pu gêner votre réservation. C'est corrigé. Si quelque chose ne s'est pas passé comme prévu, répondez simplement à cet e-mail.", cta: "Retourner sur le site" },
      { subject: "A technical issue, sorry", eyebrow: "Information", title: "A problem on the site.", body: "Hello,\n\nOur site ran into a technical problem that may have affected your booking. It's fixed. If anything didn't go as planned, simply reply to this email.", cta: "Back to the site" }
    ),
  },
  { id: "new_perfume", kind: "campaign", label: "Nouveau parfum", when: "Annoncer une arrivée en boutique", copy: c({ subject: "", eyebrow: "", title: "", body: "", cta: "" }, { subject: "", eyebrow: "", title: "", body: "", cta: "" }) },
  { id: "event", kind: "campaign", label: "Atelier / événement", when: "Inviter à un atelier ou une soirée", copy: c({ subject: "", eyebrow: "", title: "", body: "", cta: "" }, { subject: "", eyebrow: "", title: "", body: "", cta: "" }) },
  { id: "selection", kind: "campaign", label: "Sélection du moment", when: "Mettre quelques parfums en avant", copy: c({ subject: "", eyebrow: "", title: "", body: "", cta: "" }, { subject: "", eyebrow: "", title: "", body: "", cta: "" }) },
]

export type Settings = Record<string, { enabled?: boolean; fr?: Partial<Copy>; en?: Partial<Copy> }>

export async function loadScenarioSettings(): Promise<Settings> {
  try {
    const { data } = await supabaseAdmin.from("email_templates").select("data").eq("key", "scenarios").maybeSingle()
    return (data?.data as Settings) ?? {}
  } catch {
    return {}
  }
}

export function resolveCopy(s: Scenario, st: Settings, lang: Lang): Copy {
  return { ...s.copy[lang], ...(st[s.id]?.[lang] ?? {}) }
}
export const isEnabled = (s: Scenario, st: Settings) => st[s.id]?.enabled ?? (s.kind === "auto" && !s.defaultOff)

export type Vars = { prenom?: string; date?: string; heure?: string; prestation?: string; parfum?: string; adresse?: string; url?: string; lien?: string }
const fill = (t: string, v: Vars) =>
  t
    .replace(/\{(prenom|date|heure|prestation|parfum|adresse|lien)\}/g, (_m, k: keyof Vars) => String(v[k] ?? ""))
    .replace(/ ,/g, ",")
    .replace(/,\s*([.!?…])/g, "$1")
    .replace(/,\s*$/g, "")
    .replace(/\n{3,}/g, "\n\n")

// remplace les {prenom}, {commande}… dans tous les textes d'un bloc
export function fillDeep<T>(x: T, v: Vars): T {
  if (typeof x === "string") return fill(x, v) as T
  if (Array.isArray(x)) return x.map((i) => fillDeep(i, v)) as T
  if (x && typeof x === "object") return Object.fromEntries(Object.entries(x as object).map(([k, val]) => [k, fillDeep(val, v)])) as T
  return x
}

export function renderScenario(copy: Copy, v: Vars, unsubUrl?: string | null, lang = "fr", footer?: { intro: string; link: string }) {
  let blocks: Block[]
  if (copy.blocks?.length) {
    blocks = fillDeep(copy.blocks, v).map((b) => (b.type === "button" && v.url ? { ...b, url: v.url } : b))
  } else {
    blocks = [
      { type: "title", eyebrow: copy.eyebrow, title: fill(copy.title, v) },
      { type: "text", text: fill(copy.body, v) },
    ]
    if (copy.cta && (v.url || copy.url)) blocks.push({ type: "button", label: copy.cta, url: v.url || copy.url, style: "solid" })
  }
  return {
    subject: stripKeep(fill(copy.subject, v)),
    html: renderDoc({ preheader: fill(copy.subject, v), blocks, unsubUrl: unsubUrl ?? null, business: BUSINESS, lang, footer }),
    text: renderText(blocks, unsubUrl ?? null, footer?.link),
  }
}

/** locale = langue du site du client (ex. « nl ») : traduction automatique si ce n'est ni fr ni en */
export type Recipient = { email: string; lang: Lang; locale?: string | null; vars: Vars; unsubUrl?: string }

export async function sendScenario(copyFor: (lang: Lang) => Copy, rs: Recipient[], testPrefix = "") {
  const from = process.env.MAIL_FROM || process.env.NEWSLETTER_FROM!
  const replyTo = process.env.NEWSLETTER_REPLY_TO || BUSINESS.email
  // une seule traduction par langue, même pour 500 destinataires
  const tr = new Map<string, Promise<{ copy: Copy; footer: { intro: string; link: string } } | null>>()
  const translated = (loc: string) => {
    if (!tr.has(loc)) tr.set(loc, translateDeep({ copy: copyFor("en"), footer: FOOTER.en }, "en", loc))
    return tr.get(loc)!
  }
  const prepared = await Promise.all(rs.map(async (r) => {
    const loc = baseLocale(r.locale)
    const t = isTranslated(loc) ? await translated(loc) : null
    return { r, copy: t?.copy ?? copyFor(t === null && isTranslated(loc) ? "en" : r.lang), footer: t?.footer, lang: t ? loc : isTranslated(loc) ? "en" : r.lang }
  }))
  const mails: Mail[] = prepared.map(({ r, copy, footer, lang }) => {
    const m = renderScenario(copy, r.vars, r.unsubUrl, lang, footer)
    return {
      from, to: [r.email], subject: testPrefix + m.subject, html: m.html, text: m.text, reply_to: replyTo,
      ...(r.unsubUrl ? { headers: { "List-Unsubscribe": `<${r.unsubUrl}>`, "List-Unsubscribe-Post": "List-Unsubscribe=One-Click" } } : {}),
    }
  })
  for (let i = 0; i < mails.length; i += 100) await resendBatch(mails.slice(i, i + 100))
  return mails.length
}

/** envoi automatique : ne fait JAMAIS échouer l'action qui le déclenche */
export async function autoSend(id: string, r: Recipient) {
  try {
    if (!resendReady()) return
    const s = SCENARIOS.find((x) => x.id === id)
    if (!s) return
    const st = await loadScenarioSettings()
    if (!isEnabled(s, st)) return
    await sendScenario((l) => resolveCopy(s, st, l), [r])
  } catch (e) {
    console.error("auto mail", id, e)
  }
}
