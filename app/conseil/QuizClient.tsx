"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useLocale } from "next-intl"
import { ArrowLeft, CalendarDays, RotateCcw } from "lucide-react"
import Product from "@/components/Product"
import type { ProductType } from "@/types/product"

/* ====================================================================
   TROUVER MON PARFUM : une question à la fois, puis les familles et
   les parfums proposés, avec la prise de rendez-vous juste en dessous.
   ==================================================================== */

type Q = { id: string; question: string; answers: { id: string; label: string }[] }
type Result = { matched: boolean; families: { id: string; name: string; line: string }[]; products: ProductType[] }

const COPY: Record<string, Record<string, string>> = {
  fr: {
    title: "Trouver mon parfum",
    start: "Commencer",
    back: "Retour",
    of: "sur",
    loading: "Un instant…",
    yourFamilies: "Vos familles olfactives",
    forYou: "Nos propositions",
    noMatch: "Nous n'avons pas encore de parfum dans ces familles : voici nos nouveautés.",
    bookTitle: "Venez les sentir en boutique",
    bookText: "Réservez un moment : nous préparons ces parfums pour vous.",
    book: "Prendre rendez-vous",
    again: "Recommencer",
    tip: "Touchez le cœur pour garder un parfum dans votre liste à essayer.",
  },
  nl: {
    title: "Mijn parfum vinden",
    start: "Beginnen",
    back: "Terug",
    of: "van",
    loading: "Even geduld…",
    yourFamilies: "Uw geurfamilies",
    forYou: "Onze voorstellen",
    noMatch: "We hebben nog geen parfum in deze families: hier zijn onze nieuwigheden.",
    bookTitle: "Kom ze ruiken in de winkel",
    bookText: "Reserveer een moment: we zetten deze parfums voor u klaar.",
    book: "Afspraak maken",
    again: "Opnieuw beginnen",
    tip: "Tik op het hartje om een parfum in uw probeerlijst te bewaren.",
  },
  en: {
    title: "Find my perfume",
    start: "Start",
    back: "Back",
    of: "of",
    loading: "One moment…",
    yourFamilies: "Your olfactive families",
    forYou: "Our suggestions",
    noMatch: "We don't have perfumes in these families yet: here are our latest arrivals.",
    bookTitle: "Come and smell them in store",
    bookText: "Book a moment: we'll prepare these perfumes for you.",
    book: "Book an appointment",
    again: "Start again",
    tip: "Tap the heart to keep a perfume in your try list.",
  },
}

const KEY = "songes-quiz-v1"

export default function QuizClient() {
  const locale = useLocale()
  const c = COPY[locale] ?? COPY.fr
  const [intro, setIntro] = useState("")
  const [questions, setQuestions] = useState<Q[] | null>(null)
  const [step, setStep] = useState(-1) // -1 = accueil
  const [answers, setAnswers] = useState<Record<string, string>>({})
  const [result, setResult] = useState<Result | null>(null)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    fetch("/api/quiz")
      .then((r) => r.json())
      .then((j) => {
        setIntro(j.intro ?? "")
        setQuestions(j.questions ?? [])
      })
      .catch(() => setQuestions([]))
    // dernier résultat gardé dans le navigateur
    try {
      const saved = JSON.parse(localStorage.getItem(KEY) || "null")
      if (saved?.answers) setAnswers(saved.answers)
    } catch {}
  }, [])

  async function finish(all: Record<string, string>) {
    setBusy(true)
    try {
      const r = await fetch("/api/quiz", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ answers: all }) })
      const j = (await r.json()) as Result
      setResult(j)
      try {
        localStorage.setItem(KEY, JSON.stringify({ answers: all, at: Date.now() }))
      } catch {}
      window.scrollTo({ top: 0, behavior: "smooth" })
    } finally {
      setBusy(false)
    }
  }

  const choose = (qid: string, aid: string) => {
    const next = { ...answers, [qid]: aid }
    setAnswers(next)
    if (!questions) return
    if (step < questions.length - 1) setStep(step + 1)
    else finish(next)
  }

  const restart = () => {
    setResult(null)
    setAnswers({})
    setStep(0)
  }

  const label = "font-info text-[11px] uppercase tracking-[0.16em] opacity-60"

  if (result) {
    const first = result.products[0]
    return (
      <main className="mx-auto w-11/12 max-w-5xl pb-28 pt-32 sm:pt-44">
        <p className={label}>{c.yourFamilies}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          {result.families.map((f, i) => (
            <div key={f.id} className={`rounded-3xl border p-5 ${i === 0 ? "border-foreground" : "border-foreground/15"}`}>
              <p className="text-xl font-semibold">{f.name}</p>
              <p className="mt-1 text-sm opacity-70">{f.line}</p>
            </div>
          ))}
        </div>

        <p className={`${label} mt-14`}>{c.forYou}</p>
        {!result.matched && <p className="mt-2 text-sm opacity-70">{c.noMatch}</p>}
        <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-10 md:grid-cols-3">
          {result.products.map((p) => (
            <Product key={p.id} product={p} />
          ))}
        </div>
        <p className="mt-6 text-xs opacity-60">{c.tip}</p>

        <section className="mt-16 rounded-3xl bg-foreground p-6 text-background sm:p-10">
          <p className="text-2xl font-semibold">{c.bookTitle}</p>
          <p className="mt-2 text-sm opacity-80">{c.bookText}</p>
          <Link
            href={first ? `/rendez-vous?parfum=${encodeURIComponent(first.slug)}` : "/rendez-vous"}
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-background px-6 text-sm font-medium text-foreground"
          >
            <CalendarDays size={17} strokeWidth={1.75} />
            {c.book}
          </Link>
        </section>

        <button type="button" onClick={restart} className="mt-8 flex cursor-pointer items-center gap-2 text-sm underline underline-offset-4 opacity-70">
          <RotateCcw size={14} /> {c.again}
        </button>
      </main>
    )
  }

  return (
    <main className="mx-auto w-11/12 max-w-2xl pb-28 pt-32 sm:pt-44">
      {step === -1 || !questions ? (
        <>
          <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{c.title}</h1>
          <p className="mt-4 text-sm leading-relaxed opacity-70">{intro}</p>
          <button
            type="button"
            disabled={!questions || questions.length === 0}
            onClick={() => setStep(0)}
            className="mt-8 h-12 cursor-pointer rounded-full bg-foreground px-8 text-sm font-medium text-background disabled:opacity-40"
          >
            {questions ? c.start : c.loading}
          </button>
        </>
      ) : busy ? (
        <p className="text-sm opacity-60">{c.loading}</p>
      ) : (
        (() => {
          const q = questions[step]
          return (
            <>
              <div className="flex items-center justify-between">
                <button type="button" onClick={() => setStep(step - 1)} className="flex cursor-pointer items-center gap-1.5 text-sm opacity-70">
                  <ArrowLeft size={15} /> {c.back}
                </button>
                <span className={label}>
                  {step + 1} {c.of} {questions.length}
                </span>
              </div>
              <div className="mt-3 h-[2px] w-full bg-foreground/10">
                <div className="h-full bg-foreground transition-all" style={{ width: `${((step + 1) / questions.length) * 100}%` }} />
              </div>
              <h2 className="mt-10 text-2xl font-semibold tracking-tight sm:text-3xl">{q.question}</h2>
              <div className="mt-8 grid gap-3">
                {q.answers.map((a) => {
                  const on = answers[q.id] === a.id
                  return (
                    <button
                      key={a.id}
                      type="button"
                      onClick={() => choose(q.id, a.id)}
                      className={`cursor-pointer rounded-2xl border px-5 py-4 text-left text-base transition active:scale-[0.99] ${
                        on ? "border-foreground bg-foreground text-background" : "border-foreground/20 hover:border-foreground/60"
                      }`}
                    >
                      {a.label}
                    </button>
                  )
                })}
              </div>
            </>
          )
        })()
      )}
    </main>
  )
}
