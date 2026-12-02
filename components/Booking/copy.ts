/* Textes des pages de rendez-vous (FR / NL / EN) */

export type BookingCopy = {
  title: string
  intro: string
  step1: string
  step2: string
  step3: string
  minutes: (n: number) => string
  places: (n: number) => string
  noSlots: string
  noSlotsDay: string
  more: string
  loading: string
  firstName: string
  lastName: string
  email: string
  phone: string
  perfume: string
  perfumeNone: string
  message: string
  messagePh: string
  confirm: string
  sending: string
  terms: string
  change: string
  full: string
  error: string
  badEmail: string
  needName: string
  doneTitle: (n: string) => string
  doneText: string
  addCal: string
  manage: string
  back: string
  manageTitle: string
  cancel: string
  cancelConfirm: string
  cancelled: string
  move: string
  moveTitle: string
  moved: string
  notFound: string
  locked: string
  status: Record<string, string>
  account: string
  bookAgain: string
}

export const BOOKING_COPY: Record<string, BookingCopy> = {
  fr: {
    title: "Réserver une expérience",
    intro: "Un moment rien que pour vous, Place du Châtelain. On prend le temps de sentir, de parler, de chercher ensemble. C'est offert et sans engagement.",
    step1: "Que souhaitez-vous ?",
    step2: "Choisissez un créneau",
    step3: "Vos coordonnées",
    minutes: (n) => `${n} min`,
    places: (n) => (n > 1 ? `${n} places` : "1 place"),
    noSlots: "Aucun créneau libre sur cette période.",
    noSlotsDay: "Complet ce jour-là.",
    more: "Jours suivants",
    loading: "Chargement…",
    firstName: "Prénom",
    lastName: "Nom (facultatif)",
    email: "E-mail",
    phone: "Téléphone (facultatif)",
    perfume: "Un parfum à essayer ? (facultatif)",
    perfumeNone: "Pas de parfum précis",
    message: "Une question, une envie ? (facultatif)",
    messagePh: "Ex. je cherche un parfum boisé pour l'hiver",
    confirm: "Confirmer le rendez-vous",
    sending: "Réservation…",
    terms: "En réservant, vous acceptez nos conditions de rendez-vous.",
    change: "Modifier",
    full: "Ce créneau vient d'être pris. Choisissez-en un autre.",
    error: "Une erreur est survenue, réessayez.",
    badEmail: "Adresse e-mail invalide.",
    needName: "Indiquez votre prénom.",
    doneTitle: (n) => (n ? `À bientôt, ${n} !` : "À bientôt !"),
    doneText: "Votre rendez-vous est confirmé. Un e-mail récapitulatif vient de vous être envoyé.",
    addCal: "Ajouter à mon calendrier",
    manage: "Gérer mon rendez-vous",
    back: "Retour aux parfums",
    manageTitle: "Votre rendez-vous",
    cancel: "Annuler le rendez-vous",
    cancelConfirm: "Annuler ce rendez-vous ?",
    cancelled: "Votre rendez-vous est annulé.",
    move: "Déplacer",
    moveTitle: "Choisissez un nouveau créneau",
    moved: "Votre rendez-vous est déplacé. Un e-mail de confirmation vient de partir.",
    notFound: "Ce rendez-vous est introuvable.",
    locked: "Ce rendez-vous ne peut plus être modifié.",
    status: { confirmed: "Confirmé", honored: "Passé", cancelled: "Annulé", no_show: "Manqué" },
    account: "Vous avez un compte ? Connectez-vous pour retrouver vos rendez-vous.",
    bookAgain: "Prendre un autre rendez-vous",
  },
  nl: {
    title: "Een ervaring reserveren",
    intro: "Een moment helemaal voor u, op de Place du Châtelain. We nemen de tijd om te ruiken, te praten en samen te zoeken. Gratis en vrijblijvend.",
    step1: "Wat wilt u?",
    step2: "Kies een tijdstip",
    step3: "Uw gegevens",
    minutes: (n) => `${n} min`,
    places: (n) => (n > 1 ? `${n} plaatsen` : "1 plaats"),
    noSlots: "Geen vrije tijdstippen in deze periode.",
    noSlotsDay: "Volzet op deze dag.",
    more: "Volgende dagen",
    loading: "Laden…",
    firstName: "Voornaam",
    lastName: "Achternaam (optioneel)",
    email: "E-mail",
    phone: "Telefoon (optioneel)",
    perfume: "Een parfum om te proberen? (optioneel)",
    perfumeNone: "Geen specifiek parfum",
    message: "Een vraag, een wens? (optioneel)",
    messagePh: "Bv. ik zoek een houtachtig parfum voor de winter",
    confirm: "Afspraak bevestigen",
    sending: "Reserveren…",
    terms: "Door te reserveren aanvaardt u onze afspraakvoorwaarden.",
    change: "Wijzigen",
    full: "Dit tijdstip is net genomen. Kies een ander.",
    error: "Er ging iets mis, probeer opnieuw.",
    badEmail: "Ongeldig e-mailadres.",
    needName: "Vul uw voornaam in.",
    doneTitle: (n) => (n ? `Tot binnenkort, ${n}!` : "Tot binnenkort!"),
    doneText: "Uw afspraak is bevestigd. U ontving zonet een e-mail met de details.",
    addCal: "Toevoegen aan mijn agenda",
    manage: "Mijn afspraak beheren",
    back: "Terug naar de parfums",
    manageTitle: "Uw afspraak",
    cancel: "Afspraak annuleren",
    cancelConfirm: "Deze afspraak annuleren?",
    cancelled: "Uw afspraak is geannuleerd.",
    move: "Verplaatsen",
    moveTitle: "Kies een nieuw tijdstip",
    moved: "Uw afspraak is verplaatst. Er is een bevestigingsmail verstuurd.",
    notFound: "Deze afspraak werd niet gevonden.",
    locked: "Deze afspraak kan niet meer gewijzigd worden.",
    status: { confirmed: "Bevestigd", honored: "Voorbij", cancelled: "Geannuleerd", no_show: "Gemist" },
    account: "Heeft u een account? Meld u aan om uw afspraken terug te vinden.",
    bookAgain: "Nog een afspraak maken",
  },
  en: {
    title: "Book an experience",
    intro: "A moment just for you, on Place du Châtelain. We take the time to smell, talk and search together. Free and without obligation.",
    step1: "What would you like?",
    step2: "Choose a time",
    step3: "Your details",
    minutes: (n) => `${n} min`,
    places: (n) => (n > 1 ? `${n} spots` : "1 spot"),
    noSlots: "No free time slot in this period.",
    noSlotsDay: "Fully booked that day.",
    more: "Next days",
    loading: "Loading…",
    firstName: "First name",
    lastName: "Last name (optional)",
    email: "E-mail",
    phone: "Phone (optional)",
    perfume: "A perfume to try? (optional)",
    perfumeNone: "No specific perfume",
    message: "A question, a wish? (optional)",
    messagePh: "E.g. I'm looking for a woody perfume for winter",
    confirm: "Confirm the appointment",
    sending: "Booking…",
    terms: "By booking, you accept our appointment terms.",
    change: "Change",
    full: "This slot has just been taken. Please choose another one.",
    error: "Something went wrong, please try again.",
    badEmail: "Invalid e-mail address.",
    needName: "Please enter your first name.",
    doneTitle: (n) => (n ? `See you soon, ${n}!` : "See you soon!"),
    doneText: "Your appointment is confirmed. A summary e-mail has just been sent to you.",
    addCal: "Add to my calendar",
    manage: "Manage my appointment",
    back: "Back to the perfumes",
    manageTitle: "Your appointment",
    cancel: "Cancel the appointment",
    cancelConfirm: "Cancel this appointment?",
    cancelled: "Your appointment is cancelled.",
    move: "Reschedule",
    moveTitle: "Choose a new time",
    moved: "Your appointment has been moved. A confirmation e-mail has been sent.",
    notFound: "This appointment could not be found.",
    locked: "This appointment can no longer be changed.",
    status: { confirmed: "Confirmed", honored: "Past", cancelled: "Cancelled", no_show: "Missed" },
    account: "Have an account? Sign in to find your appointments.",
    bookAgain: "Book another appointment",
  },
}

export const bookingCopy = (locale: string) => BOOKING_COPY[locale] ?? BOOKING_COPY.fr

const TZ = "Europe/Brussels"
const loc = (l: string) => (l === "nl" ? "nl-BE" : l === "en" ? "en-GB" : "fr-BE")

export const fmtDay = (iso: string, l: string) => new Date(iso).toLocaleDateString(loc(l), { timeZone: TZ, weekday: "long", day: "numeric", month: "long" })
export const fmtTime = (iso: string, l: string) => new Date(iso).toLocaleTimeString(loc(l), { timeZone: TZ, hour: "2-digit", minute: "2-digit" })
export const fmtChip = (date: string, l: string) => {
  const d = new Date(`${date}T12:00:00Z`)
  return {
    wd: d.toLocaleDateString(loc(l), { timeZone: "UTC", weekday: "short" }).replace(".", ""),
    day: d.toLocaleDateString(loc(l), { timeZone: "UTC", day: "numeric" }),
    month: d.toLocaleDateString(loc(l), { timeZone: "UTC", month: "short" }).replace(".", ""),
  }
}
