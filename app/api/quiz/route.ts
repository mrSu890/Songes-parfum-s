import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { localize } from "@/lib/translate"
import { CARD_SELECT, sortImages } from "@/lib/perfumes"
import { getFamilyCopy } from "@/lib/olfactive"
import { loadQuiz, pick, rankFamilies } from "@/lib/quiz"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const localeOf = async () => {
  const l = (await cookies()).get("NEXT_LOCALE")?.value
  return l === "nl" || l === "en" ? l : "fr"
}

/* GET : les questions dans la langue du visiteur */
export async function GET() {
  const [quiz, locale] = await Promise.all([loadQuiz(), localeOf()])
  return NextResponse.json({
    intro: pick(quiz.intro, locale),
    questions: quiz.questions.map((q) => ({ id: q.id, question: pick(q.question, locale), answers: q.answers.map((x) => ({ id: x.id, label: pick(x.label, locale) })) })),
  })
}

/* POST { answers: { idQuestion: idRéponse } } : familles et parfums proposés */
export async function POST(req: Request) {
  const b = await req.json().catch(() => null)
  const answers: Record<string, string> = b && typeof b.answers === "object" && b.answers ? b.answers : {}
  const [quiz, locale] = await Promise.all([loadQuiz(), localeOf()])
  const ranked = rankFamilies(quiz, answers)
  const top = ranked.slice(0, 3)

  const { data } = await supabaseAdmin.from("products").select(CARD_SELECT).eq("is_hidden", false).eq("is_archived", false).limit(500)
  const all = ((data ?? []) as any[]).map(sortImages)
  const scoreOf = new Map(ranked.map((r) => [r.id, r.score]))
  const scored = all
    .map((p) => ({ p, s: (scoreOf.get(p.olfactive_family) ?? 0) - (p.coming_soon ? 0.5 : 0) }))
    .filter((x) => x.s > 0)
    .sort((x, y) => y.s - x.s || String(y.p.createdAt).localeCompare(String(x.p.createdAt)))
    .map((x) => x.p)
  // rien ne correspond : les nouveautés
  const products = (scored.length ? scored : all.sort((x, y) => String(y.createdAt).localeCompare(String(x.createdAt)))).slice(0, 6)

  return NextResponse.json({
    matched: scored.length > 0,
    families: top.map((f) => getFamilyCopy(f.id, locale)),
    products: await localize(products),
  })
}
