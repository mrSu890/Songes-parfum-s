import { BUSINESS } from "@/lib/business"

/* ====================================================================
   PAGES LÉGALES : conditions, rendez-vous, mentions légales, contact, FAQ
   Textes en français et en anglais (le néerlandais voit l'anglais tant qu'il n'est pas écrit).
   Tout se modifie aussi dans Admin > Pages légales.
   À faire relire par un professionnel avant le lancement.
   ==================================================================== */

export const LEGAL_SLUGS = ["terms", "appointments", "legal-notice", "contact", "faq"] as const
export type LegalSlug = (typeof LEGAL_SLUGS)[number]

export type LegalDoc = { title: string; intro?: string; sections: { h: string; p: string[] }[] }
type Lang = "en" | "fr"

const b = BUSINESS
const address = [b.street, [b.postalCode, b.city].filter(Boolean).join(" "), b.country].filter(Boolean).join(", ")
const idLines = (lang: Lang) =>
  [
    [b.name, b.legalForm ? `(${b.legalForm})` : "", b.owner ? `— ${b.owner}` : ""].filter(Boolean).join(" "),
    address,
    b.registration ? (lang === "fr" ? `Numéro d'entreprise (BCE) : ${b.registration}` : `Company number (BCE/KBO): ${b.registration}`) : "",
    b.vat ? (lang === "fr" ? `Numéro de TVA : ${b.vat}` : `VAT number: ${b.vat}`) : "",
    b.email ? `E-mail : ${b.email}` : "",
    b.phone ? (lang === "fr" ? `Téléphone : ${b.phone}` : `Phone: ${b.phone}`) : "",
  ].filter(Boolean)

const EN: Record<LegalSlug, LegalDoc> = {
  faq: {
    title: "FAQ",
    sections: [
      { h: "Can I buy perfumes on the website?", p: ["No. The website lets you discover our perfumes, save the ones you'd like to try and book a moment in store. All purchases are made in the shop."] },
      { h: "Why book an appointment?", p: ["So that we can take the time for you: we prepare a selection based on your tastes and your try list. You can of course also drop by during opening hours."] },
      { h: "How do I book?", p: ["Go to “Book an appointment”, choose the type of visit, a free slot, then leave your contact details. You receive a confirmation e-mail with a link to cancel or reschedule."] },
      { h: "Can I cancel or move my appointment?", p: ["Yes, at any time, with the link in your confirmation e-mail or from your account. Thank you for letting us know as early as possible so the slot can go to someone else."] },
      { h: "What is the “try list”?", p: ["Tap the heart on a perfume to add it to your list. We see it when preparing your appointment. You need a free account to keep it."] },
      { h: "Is the price shown the final price?", p: ["When a price is shown, it is the indicative in-store price. It may change; the price in the shop applies."] },
      { h: "Any tips before coming?", p: ["Avoid wearing perfume on the day of your visit: your skin will be freer for the tests."] },
    ],
  },
  appointments: {
    title: "Appointments",
    intro: "Conditions for appointments booked on this website.",
    sections: [
      { h: "Booking", p: ["An appointment is confirmed when you receive the confirmation e-mail. It is free and does not commit you to any purchase."] },
      { h: "Cancelling or rescheduling", p: ["You can cancel or reschedule free of charge with the link in your e-mail or from your account. Please let us know as early as possible."] },
      { h: "Delays and absences", p: ["Beyond 15 minutes late, we may need to shorten or move your appointment. After several unannounced absences, we may refuse new online bookings."] },
      { h: "Personal data", p: ["Your name, e-mail and phone number are only used to manage your appointment and contact you about it. See our Privacy policy."] },
    ],
  },
  terms: {
    title: "Terms of use",
    intro: "These terms apply to the use of this website.",
    sections: [
      { h: "1. Publisher", p: idLines("en") },
      { h: "2. Purpose of the website", p: ["The website presents our perfumes and our shop, and lets you create an account, keep a try list, book appointments and subscribe to our newsletter. No sale takes place online."] },
      { h: "3. Account", p: ["You are responsible for keeping your login details confidential. You can delete your account at any time by contacting us."] },
      { h: "4. Information and prices", p: ["We take care to keep the information accurate. Prices shown are indicative; the in-store price applies."] },
      { h: "5. Personal data", p: ["See our Privacy policy."] },
      { h: "6. Intellectual property", p: [`The texts, images and logos of this website belong to ${b.name} or its partners and cannot be copied without written permission.`] },
      { h: "7. Applicable law", p: ["These terms are governed by Belgian law. In case of a dispute, contact us first so we can find a solution together."] },
    ],
  },
  "legal-notice": {
    title: "Legal notice",
    sections: [
      { h: "Publisher of the website", p: idLines("en") },
      { h: "Hosting and services", p: ["Website hosted by Vercel Inc. (USA). Data stored with Supabase. E-mails sent with Resend."] },
      { h: "Intellectual property", p: [`All content of this website belongs to ${b.name} or its partners. Any reproduction without written permission is forbidden.`] },
    ],
  },
  contact: {
    title: "Contact",
    intro: "A question about a perfume or an appointment? We would love to hear from you.",
    sections: [
      { h: "Write to us", p: [b.email ? `E-mail: ${b.email}` : "Use the contact details below."] },
      ...(b.phone ? [{ h: "Call us", p: [b.phone] }] : []),
      ...(b.instagram ? [{ h: "Follow us", p: [`Instagram: ${b.instagram}`] }] : []),
      { h: "The shop", p: idLines("en") },
    ],
  },
}

const FR: Record<LegalSlug, LegalDoc> = {
  faq: {
    title: "FAQ",
    sections: [
      { h: "Peut-on acheter les parfums sur le site ?", p: ["Non. Le site vous permet de découvrir nos parfums, de garder ceux que vous aimeriez essayer et de réserver un moment en boutique. Tous les achats se font en boutique."] },
      { h: "Pourquoi prendre rendez-vous ?", p: ["Pour que nous prenions le temps pour vous : nous préparons une sélection selon vos goûts et votre liste à essayer. Vous pouvez bien sûr aussi passer pendant les heures d'ouverture."] },
      { h: "Comment réserver ?", p: ["Allez dans « Prendre rendez-vous », choisissez le type de visite, un créneau libre, puis laissez vos coordonnées. Vous recevez un e-mail de confirmation avec un lien pour annuler ou déplacer."] },
      { h: "Puis-je annuler ou déplacer mon rendez-vous ?", p: ["Oui, à tout moment, avec le lien de votre e-mail de confirmation ou depuis votre compte. Merci de nous prévenir le plus tôt possible pour libérer le créneau."] },
      { h: "Qu'est-ce que la « liste à essayer » ?", p: ["Touchez le cœur d'un parfum pour l'ajouter à votre liste. Nous la voyons pour préparer votre rendez-vous. Un compte gratuit est nécessaire pour la garder."] },
      { h: "Le prix affiché est-il définitif ?", p: ["Quand un prix est affiché, c'est le prix indicatif en boutique. Il peut évoluer : le prix en boutique fait foi."] },
      { h: "Un conseil avant de venir ?", p: ["Évitez de vous parfumer le jour de votre visite : votre peau sera plus libre pour les essais."] },
    ],
  },
  appointments: {
    title: "Rendez-vous",
    intro: "Conditions des rendez-vous réservés sur ce site.",
    sections: [
      { h: "Réservation", p: ["Un rendez-vous est confirmé à la réception de l'e-mail de confirmation. Il est gratuit et ne vous engage à aucun achat."] },
      { h: "Annuler ou déplacer", p: ["Vous pouvez annuler ou déplacer gratuitement avec le lien de votre e-mail ou depuis votre compte. Merci de nous prévenir le plus tôt possible."] },
      { h: "Retards et absences", p: ["Au-delà de 15 minutes de retard, nous pourrons raccourcir ou déplacer votre rendez-vous. Après plusieurs absences non prévenues, nous pourrons refuser de nouvelles réservations en ligne."] },
      { h: "Données personnelles", p: ["Votre nom, votre e-mail et votre téléphone servent uniquement à gérer votre rendez-vous et à vous contacter à son sujet. Voir notre politique de confidentialité."] },
    ],
  },
  terms: {
    title: "Conditions d'utilisation",
    intro: "Ces conditions s'appliquent à l'utilisation de ce site.",
    sections: [
      { h: "1. Éditeur", p: idLines("fr") },
      { h: "2. Objet du site", p: ["Le site présente nos parfums et notre boutique, et permet de créer un compte, de garder une liste à essayer, de prendre rendez-vous et de s'inscrire à la newsletter. Aucune vente n'a lieu en ligne."] },
      { h: "3. Compte", p: ["Vous êtes responsable de la confidentialité de vos identifiants. Vous pouvez supprimer votre compte à tout moment en nous contactant."] },
      { h: "4. Informations et prix", p: ["Nous veillons à l'exactitude des informations. Les prix affichés sont indicatifs ; le prix en boutique fait foi."] },
      { h: "5. Données personnelles", p: ["Voir notre politique de confidentialité."] },
      { h: "6. Propriété intellectuelle", p: [`Les textes, images et logos de ce site appartiennent à ${b.name} ou à ses partenaires et ne peuvent être copiés sans autorisation écrite.`] },
      { h: "7. Droit applicable", p: ["Ces conditions sont soumises au droit belge. En cas de litige, contactez-nous d'abord pour trouver une solution ensemble."] },
    ],
  },
  "legal-notice": {
    title: "Mentions légales",
    sections: [
      { h: "Éditeur du site", p: idLines("fr") },
      { h: "Hébergement et services", p: ["Site hébergé par Vercel Inc. (États-Unis). Données conservées chez Supabase. E-mails envoyés avec Resend."] },
      { h: "Propriété intellectuelle", p: [`Tout le contenu de ce site appartient à ${b.name} ou à ses partenaires. Toute reproduction sans autorisation écrite est interdite.`] },
    ],
  },
  contact: {
    title: "Contact",
    intro: "Une question sur un parfum ou un rendez-vous ? Nous serons ravis de vous lire.",
    sections: [
      { h: "Écrivez-nous", p: [b.email ? `E-mail : ${b.email}` : "Utilisez les coordonnées ci-dessous."] },
      ...(b.phone ? [{ h: "Appelez-nous", p: [b.phone] }] : []),
      ...(b.instagram ? [{ h: "Suivez-nous", p: [`Instagram : ${b.instagram}`] }] : []),
      { h: "La boutique", p: idLines("fr") },
    ],
  },
}

export function isLegalSlug(v: string): v is LegalSlug {
  return (LEGAL_SLUGS as readonly string[]).includes(v)
}

export function getLegalDoc(slug: LegalSlug, locale: string): LegalDoc {
  return (locale === "fr" ? FR : EN)[slug]
}
