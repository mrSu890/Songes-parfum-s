"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import { CalendarCog, ChevronLeft, ChevronRight, ListChecks, Plus } from "lucide-react"
import { AdminButton, ApptStatusBadge, PageHeader, Skeleton } from "@/components/Admin/ui/kit"
import { api, errorMessage, notify } from "@/lib/adminApi"
import ApptSheet from "@/components/Admin/Appointments/ApptSheet"
import NewApptSheet from "@/components/Admin/Appointments/NewApptSheet"
import { type AdminAppt, addDays, brusselsDate, dayRange, hhmm, mondayOf } from "@/components/Admin/Appointments/shared"

/* ====================================================================
   AGENDA : jour ou semaine, en heure de Bruxelles
   Toucher un rendez-vous ouvre sa fiche (statut, note, déplacer…)
   ==================================================================== */

type View = "day" | "week"

const longDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-BE", { timeZone: "UTC", weekday: "long", day: "numeric", month: "long" })
const shortDate = (date: string) => new Date(`${date}T12:00:00Z`).toLocaleDateString("fr-BE", { timeZone: "UTC", weekday: "short", day: "numeric" })

export default function AgendaPage() {
  const today = brusselsDate(Date.now())
  const [view, setView] = useState<View>("day")
  const [date, setDate] = useState(today)
  const [list, setList] = useState<AdminAppt[] | null>(null)
  const [showCancelled, setShowCancelled] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)
  const [adding, setAdding] = useState(false)

  const start = view === "day" ? date : mondayOf(date)
  const span = view === "day" ? 1 : 7

  const load = useCallback(async () => {
    setList(null)
    try {
      const { from, to } = dayRange(start, span)
      const r = await api.get<{ appointments: AdminAppt[] }>(`/api/admin/appointments?from=${encodeURIComponent(from)}&to=${encodeURIComponent(to)}`)
      setList(r.appointments)
    } catch (e) {
      notify.error(errorMessage(e))
      setList([])
    }
  }, [start, span])

  useEffect(() => {
    load()
  }, [load])

  const days = useMemo(() => Array.from({ length: span }, (_, i) => addDays(start, i)), [start, span])
  const byDay = useMemo(() => {
    const m = new Map<string, AdminAppt[]>()
    for (const a of list ?? []) {
      if (!showCancelled && a.status === "cancelled") continue
      const k = brusselsDate(a.start_at)
      m.set(k, [...(m.get(k) ?? []), a])
    }
    return m
  }, [list, showCancelled])

  const move = (dir: 1 | -1) => setDate((d) => addDays(d, dir * span))
  const title = view === "day" ? longDate(date) : `Semaine du ${longDate(start).replace(/^\w+\s/, "")}`

  const Card = ({ a }: { a: AdminAppt }) => (
    <button
      type="button"
      onClick={() => setOpenId(a.id)}
      className={`w-full cursor-pointer rounded-2xl border p-3 text-left transition hover:shadow-sm ${
        a.status === "cancelled" ? "border-dashed border-[#e0dbd3] opacity-50" : "border-[#e9e5df] bg-white"
      }`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-semibold tabular-nums">
          {hhmm(a.start_at)}
          <span className="font-normal text-[#9a948a]"> – {hhmm(a.end_at)}</span>
        </span>
        {a.status !== "confirmed" && <ApptStatusBadge status={a.status} />}
      </div>
      <p className="mt-1 truncate text-sm font-medium">{a.name ?? a.email}</p>
      <p className="truncate text-xs text-[#7a756d]">{[a.service, a.product].filter(Boolean).join(" · ")}</p>
    </button>
  )

  return (
    <>
      <PageHeader
        title="Agenda"
        actions={
          <>
            <AdminButton href="/admin/appointments" icon={ListChecks}>
              Liste
            </AdminButton>
            <AdminButton href="/admin/appointments/settings" icon={CalendarCog}>
              Créneaux
            </AdminButton>
            <AdminButton variant="primary" icon={Plus} onClick={() => setAdding(true)}>
              Ajouter
            </AdminButton>
          </>
        }
      />

      <div className="mb-5 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-[#e0dbd3]">
          {(
            [
              ["day", "Jour"],
              ["week", "Semaine"],
            ] as [View, string][]
          ).map(([id, l]) => (
            <button key={id} type="button" onClick={() => setView(id)} className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm ${view === id ? "bg-[#171717] text-white" : ""}`}>
              {l}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1">
          <button type="button" aria-label="Précédent" onClick={() => move(-1)} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white ring-1 ring-[#e0dbd3]">
            <ChevronLeft size={16} />
          </button>
          <button type="button" onClick={() => setDate(today)} className="h-9 cursor-pointer rounded-full bg-white px-3.5 text-sm ring-1 ring-[#e0dbd3]">
            Aujourd&apos;hui
          </button>
          <button type="button" aria-label="Suivant" onClick={() => move(1)} className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full bg-white ring-1 ring-[#e0dbd3]">
            <ChevronRight size={16} />
          </button>
        </div>
        <input type="date" value={date} onChange={(e) => e.target.value && setDate(e.target.value)} className="h-9 rounded-full bg-white px-3 text-sm ring-1 ring-[#e0dbd3] outline-none" aria-label="Aller à une date" />
        <label className="ml-auto flex items-center gap-2 text-xs text-[#7a756d]">
          <input type="checkbox" checked={showCancelled} onChange={(e) => setShowCancelled(e.target.checked)} />
          Afficher les annulés
        </label>
      </div>

      <h2 className="mb-4 text-lg font-semibold capitalize">{title}</h2>

      {!list ? (
        <Skeleton className="h-40" />
      ) : view === "day" ? (
        <div className="max-w-xl space-y-2">
          {(byDay.get(date) ?? []).length === 0 ? (
            <p className="rounded-2xl border border-dashed border-[#ddd7cd] p-6 text-center text-sm text-[#7a756d]">Aucun rendez-vous ce jour-là.</p>
          ) : (
            (byDay.get(date) ?? []).map((a) => <Card key={a.id} a={a} />)
          )}
        </div>
      ) : (
        <div className="grid gap-4 lg:grid-cols-7 lg:gap-2">
          {days.map((d) => {
            const items = byDay.get(d) ?? []
            return (
              <div key={d} className={`rounded-2xl p-2 ${d === today ? "bg-[#171717]/[0.04]" : ""}`}>
                <button type="button" onClick={() => { setDate(d); setView("day") }} className="mb-2 w-full cursor-pointer text-left text-xs font-medium capitalize text-[#3d3a35]">
                  {shortDate(d)} <span className="text-[#9a948a]">· {items.length}</span>
                </button>
                <div className="space-y-2">
                  {items.length === 0 ? <p className="text-xs text-[#c0bab0]">—</p> : items.map((a) => <Card key={a.id} a={a} />)}
                </div>
              </div>
            )
          })}
        </div>
      )}

      <ApptSheet id={openId} onClose={() => setOpenId(null)} onChanged={() => load()} />
      <NewApptSheet open={adding} defaultDate={date} onClose={() => setAdding(false)} onCreated={load} />
    </>
  )
}
