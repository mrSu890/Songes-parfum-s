"use client"

import { useEffect, useState } from "react"
import { ArrowDown, ArrowUp, ExternalLink, Plus, RotateCcw, Save, Trash2 } from "lucide-react"
import { AdminButton, PageHeader, Panel, Skeleton } from "@/components/Admin/ui/kit"
import { Field, inputClass } from "@/components/Admin/ui/controls"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { FAMILY_ADMIN_LIST } from "@/lib/olfactive"

/* ====================================================================
   QUESTIONNAIRE CONSEIL (admin)
   Chaque réponse est reliée à une ou plusieurs familles olfactives :
   les familles les plus choisies donnent les parfums proposés au client.
   Textes en français ; néerlandais et anglais facultatifs (sinon le français s'affiche).
   ==================================================================== */

type L3 = { fr: string; nl?: string; en?: string }
type Answer = { id: string; label: L3; families: string[] }
type Question = { id: string; question: L3; answers: Answer[] }
type Quiz = { intro: L3; questions: Question[] }

const uid = () => Math.random().toString(36).slice(2, 8)

function Texts({ value, onChange, area, placeholder }: { value: L3; onChange: (v: L3) => void; area?: boolean; placeholder?: string }) {
  const [more, setMore] = useState(!!(value.nl || value.en))
  const El = area ? "textarea" : "input"
  const cls = `${inputClass} ${area ? "min-h-[72px]" : ""}`
  return (
    <div className="space-y-2">
      <El className={cls} value={value.fr} placeholder={placeholder} onChange={(e: any) => onChange({ ...value, fr: e.target.value })} />
      {more ? (
        <>
          <El className={cls} value={value.nl ?? ""} placeholder="Néerlandais (facultatif)" onChange={(e: any) => onChange({ ...value, nl: e.target.value })} />
          <El className={cls} value={value.en ?? ""} placeholder="Anglais (facultatif)" onChange={(e: any) => onChange({ ...value, en: e.target.value })} />
        </>
      ) : (
        <button type="button" onClick={() => setMore(true)} className="cursor-pointer text-xs text-[#7a756d] underline underline-offset-4">
          + néerlandais / anglais
        </button>
      )}
    </div>
  )
}

export default function QuizAdminPage() {
  const [quiz, setQuiz] = useState<Quiz | null>(null)
  const [defaults, setDefaults] = useState<Quiz | null>(null)
  const [dirty, setDirty] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    api
      .get<{ quiz: Quiz; defaults: Quiz }>("/api/admin/quiz")
      .then((r) => {
        setQuiz(r.quiz)
        setDefaults(r.defaults)
      })
      .catch((e) => notify.error(errorMessage(e)))
  }, [])

  const update = (fn: (q: Quiz) => Quiz) => {
    setQuiz((q) => (q ? fn(structuredClone(q)) : q))
    setDirty(true)
  }

  async function save() {
    if (!quiz) return
    setBusy(true)
    try {
      await api.put("/api/admin/quiz", { quiz })
      setDirty(false)
      notify.success("Questionnaire enregistré")
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (!quiz) return <Skeleton className="h-64" />

  return (
    <>
      <PageHeader
        title="Questionnaire conseil"
        description="Les questions posées sur la page « Trouver mon parfum »."
        actions={
          <>
            <AdminButton href="/conseil" icon={ExternalLink}>
              Voir
            </AdminButton>
            <AdminButton variant="primary" icon={Save} onClick={save} disabled={busy || !dirty}>
              {busy ? "…" : dirty ? "Enregistrer" : "Enregistré"}
            </AdminButton>
          </>
        }
      />

      <div className="space-y-4 pb-24">
        <Panel title="Introduction">
          <Texts value={quiz.intro} area onChange={(v) => update((q) => ({ ...q, intro: v }))} />
        </Panel>

        {quiz.questions.map((qu, qi) => (
          <Panel
            key={qu.id}
            title={`Question ${qi + 1}`}
            action={
              <div className="flex gap-1">
                <Mini label="Monter" disabled={qi === 0} onClick={() => update((q) => { const l = q.questions; [l[qi - 1], l[qi]] = [l[qi], l[qi - 1]]; return q })}>
                  <ArrowUp size={14} />
                </Mini>
                <Mini label="Descendre" disabled={qi === quiz.questions.length - 1} onClick={() => update((q) => { const l = q.questions; [l[qi + 1], l[qi]] = [l[qi], l[qi + 1]]; return q })}>
                  <ArrowDown size={14} />
                </Mini>
                <Mini label="Supprimer" onClick={() => window.confirm("Supprimer cette question ?") && update((q) => ({ ...q, questions: q.questions.filter((_, k) => k !== qi) }))}>
                  <Trash2 size={14} />
                </Mini>
              </div>
            }
          >
            <Field label="Question">
              <Texts value={qu.question} onChange={(v) => update((q) => { q.questions[qi].question = v; return q })} />
            </Field>
            <div className="mt-5 space-y-3">
              {qu.answers.map((an, ai) => (
                <div key={an.id} className="rounded-2xl border border-[#e9e5df] p-3">
                  <div className="flex items-start gap-2">
                    <div className="flex-1">
                      <Texts value={an.label} placeholder={`Réponse ${ai + 1}`} onChange={(v) => update((q) => { q.questions[qi].answers[ai].label = v; return q })} />
                    </div>
                    <Mini label="Supprimer la réponse" onClick={() => update((q) => { q.questions[qi].answers = q.questions[qi].answers.filter((_, k) => k !== ai); return q })}>
                      <Trash2 size={14} />
                    </Mini>
                  </div>
                  <p className="mb-1.5 mt-3 text-xs text-[#7a756d]">Familles proposées si on choisit cette réponse</p>
                  <div className="flex flex-wrap gap-1.5">
                    {FAMILY_ADMIN_LIST.map((f) => {
                      const on = an.families.includes(f.id)
                      return (
                        <button
                          key={f.id}
                          type="button"
                          onClick={() => update((q) => { const a = q.questions[qi].answers[ai]; a.families = on ? a.families.filter((x) => x !== f.id) : [...a.families, f.id]; return q })}
                          className={`cursor-pointer rounded-full px-2.5 py-1 text-xs ring-1 ${on ? "bg-[#171717] text-white ring-[#171717]" : "bg-white ring-[#e0dbd3]"}`}
                        >
                          {f.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              ))}
              <AdminButton icon={Plus} onClick={() => update((q) => { q.questions[qi].answers.push({ id: uid(), label: { fr: "" }, families: [] }); return q })}>
                Ajouter une réponse
              </AdminButton>
            </div>
          </Panel>
        ))}

        <div className="flex flex-wrap gap-2">
          <AdminButton icon={Plus} onClick={() => update((q) => ({ ...q, questions: [...q.questions, { id: uid(), question: { fr: "" }, answers: [{ id: uid(), label: { fr: "" }, families: [] }, { id: uid(), label: { fr: "" }, families: [] }] }] }))}>
            Ajouter une question
          </AdminButton>
          {defaults && (
            <AdminButton
              variant="ghost"
              icon={RotateCcw}
              onClick={() => {
                if (!window.confirm("Remettre le questionnaire d'origine ? (il faudra enregistrer)")) return
                setQuiz(structuredClone(defaults))
                setDirty(true)
              }}
            >
              Questionnaire d&apos;origine
            </AdminButton>
          )}
        </div>
      </div>
    </>
  )
}

function Mini({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled} className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#171717]/[0.06] disabled:opacity-30">
      {children}
    </button>
  )
}
