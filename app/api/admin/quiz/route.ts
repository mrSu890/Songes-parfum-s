import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { DEFAULT_QUIZ, cleanQuiz, loadQuiz } from "@/lib/quiz"

export const runtime = "nodejs"

/* ADMIN > QUESTIONNAIRE CONSEIL */
export async function GET() {
  return NextResponse.json({ quiz: await loadQuiz(), defaults: DEFAULT_QUIZ })
}

export async function PUT(req: Request) {
  const b = await req.json().catch(() => null)
  const quiz = cleanQuiz(b?.quiz)
  if (!quiz) return NextResponse.json({ error: "Chaque question doit avoir un texte et au moins 2 réponses remplies." }, { status: 400 })
  const { error } = await supabaseAdmin.from("site_settings").upsert({ key: "quiz", value: quiz, updated_at: new Date().toISOString() }, { onConflict: "key" })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
