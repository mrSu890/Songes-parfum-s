import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { FAMILY_ORDER, isFamilyId, type FamilyId } from "@/lib/olfactive"

/* ====================================================================
   QUESTIONNAIRE CONSEIL
   Chaque réponse pointe vers une ou plusieurs familles olfactives.
   À la fin, les familles qui reviennent le plus donnent les parfums proposés.
   Modifiable dans Admin > Questionnaire conseil (clé « quiz » de site_settings).
   ==================================================================== */

export type L3 = { fr: string; nl?: string; en?: string }
export type QuizAnswer = { id: string; label: L3; families: FamilyId[] }
export type QuizQuestion = { id: string; question: L3; answers: QuizAnswer[] }
export type Quiz = { intro: L3; questions: QuizQuestion[] }

const a = (id: string, fr: string, nl: string, en: string, families: FamilyId[]): QuizAnswer => ({ id, label: { fr, nl, en }, families })

export const DEFAULT_QUIZ: Quiz = {
  intro: {
    fr: "Cinq questions, une minute : nous vous proposons les parfums qui vous ressemblent.",
    nl: "Vijf vragen, één minuut: we stellen de parfums voor die bij u passen.",
    en: "Five questions, one minute: we suggest the perfumes that suit you.",
  },
  questions: [
    {
      id: "moment",
      question: { fr: "Quand porterez-vous ce parfum ?", nl: "Wanneer draagt u dit parfum?", en: "When will you wear this perfume?" },
      answers: [
        a("day", "Au quotidien", "Elke dag", "Every day", ["agrume", "aromatique", "musque", "vert"]),
        a("work", "Au travail", "Op het werk", "At work", ["musque", "floral", "boise"]),
        a("night", "Le soir, pour sortir", "'s Avonds, om uit te gaan", "In the evening, going out", ["ambre", "epice", "cuir", "gourmand"]),
        a("gift", "C'est pour offrir", "Het is een cadeau", "It's a gift", ["floral", "fruite", "gourmand"]),
      ],
    },
    {
      id: "scene",
      question: { fr: "Quelle image vous attire le plus ?", nl: "Welk beeld spreekt u het meest aan?", en: "Which picture appeals to you most?" },
      answers: [
        a("garden", "Un jardin après la pluie", "Een tuin na de regen", "A garden after the rain", ["vert", "aromatique"]),
        a("bouquet", "Un bouquet de fleurs", "Een boeket bloemen", "A bouquet of flowers", ["floral", "fruite"]),
        a("forest", "Une forêt, un feu de bois", "Een bos, een houtvuur", "A forest, a wood fire", ["boise", "cuir", "epice"]),
        a("bakery", "Une pâtisserie, une vanille", "Een patisserie, vanille", "A pastry shop, vanilla", ["gourmand", "ambre"]),
        a("sea", "La mer, le soleil", "De zee, de zon", "The sea, the sun", ["agrume", "musque"]),
      ],
    },
    {
      id: "intensity",
      question: { fr: "Quelle présence aimez-vous ?", nl: "Welke aanwezigheid verkiest u?", en: "How present should it be?" },
      answers: [
        a("light", "Légère et fraîche", "Licht en fris", "Light and fresh", ["agrume", "vert", "aromatique"]),
        a("soft", "Douce, comme une seconde peau", "Zacht, als een tweede huid", "Soft, like a second skin", ["musque", "floral", "gourmand"]),
        a("strong", "Intense, qu'on la remarque", "Intens, opvallend", "Intense, noticeable", ["ambre", "cuir", "epice", "chypre"]),
      ],
    },
    {
      id: "season",
      question: { fr: "Votre saison préférée ?", nl: "Uw favoriete seizoen?", en: "Your favourite season?" },
      answers: [
        a("spring", "Le printemps", "De lente", "Spring", ["floral", "vert"]),
        a("summer", "L'été", "De zomer", "Summer", ["agrume", "fruite", "aromatique"]),
        a("autumn", "L'automne", "De herfst", "Autumn", ["boise", "chypre", "epice"]),
        a("winter", "L'hiver", "De winter", "Winter", ["ambre", "gourmand", "cuir"]),
      ],
    },
    {
      id: "note",
      question: { fr: "Une note que vous aimez déjà ?", nl: "Een noot waar u al van houdt?", en: "A note you already love?" },
      answers: [
        a("citrus", "Les agrumes", "Citrus", "Citrus", ["agrume"]),
        a("rose", "La rose, le jasmin", "Roos, jasmijn", "Rose, jasmine", ["floral"]),
        a("wood", "Les bois, le vétiver", "Hout, vetiver", "Woods, vetiver", ["boise"]),
        a("vanilla", "La vanille", "Vanille", "Vanilla", ["gourmand", "ambre"]),
        a("none", "Je ne sais pas encore", "Ik weet het nog niet", "I don't know yet", []),
      ],
    },
  ],
}

const cleanL3 = (v: any, max: number): L3 => ({
  fr: String(v?.fr ?? "").trim().slice(0, max),
  ...(String(v?.nl ?? "").trim() ? { nl: String(v.nl).trim().slice(0, max) } : {}),
  ...(String(v?.en ?? "").trim() ? { en: String(v.en).trim().slice(0, max) } : {}),
})

/** Nettoie un questionnaire envoyé par l'admin */
export function cleanQuiz(raw: any): Quiz | null {
  if (!raw || !Array.isArray(raw.questions)) return null
  const questions: QuizQuestion[] = raw.questions.slice(0, 12).map((q: any, i: number) => ({
    id: String(q?.id || `q${i}`).slice(0, 40),
    question: cleanL3(q?.question, 200),
    answers: (Array.isArray(q?.answers) ? q.answers : []).slice(0, 8).map((x: any, j: number) => ({
      id: String(x?.id || `a${j}`).slice(0, 40),
      label: cleanL3(x?.label, 120),
      families: (Array.isArray(x?.families) ? x.families : []).filter(isFamilyId),
    })),
  }))
  if (questions.some((q) => !q.question.fr || q.answers.length < 2 || q.answers.some((x) => !x.label.fr))) return null
  return { intro: cleanL3(raw.intro, 400), questions }
}

export async function loadQuiz(): Promise<Quiz> {
  try {
    const { data } = await supabaseAdmin.from("site_settings").select("value").eq("key", "quiz").maybeSingle()
    return cleanQuiz(data?.value) ?? DEFAULT_QUIZ
  } catch {
    return DEFAULT_QUIZ
  }
}

export const pick = (l: L3, locale: string) => (locale === "nl" ? l.nl : locale === "en" ? l.en : undefined) || l.fr

/** Familles classées selon les réponses (la plus citée d'abord) */
export function rankFamilies(quiz: Quiz, answers: Record<string, string>): { id: FamilyId; score: number }[] {
  const score = new Map<FamilyId, number>()
  for (const q of quiz.questions) {
    const ans = q.answers.find((x) => x.id === answers[q.id])
    for (const f of ans?.families ?? []) score.set(f, (score.get(f) ?? 0) + 1)
  }
  return [...score.entries()]
    .sort((x, y) => y[1] - x[1] || FAMILY_ORDER.indexOf(x[0]) - FAMILY_ORDER.indexOf(y[0]))
    .map(([id, s]) => ({ id, score: s }))
}
