"use client"

import { useEffect, useMemo, useState } from "react"
import { useLocale } from "next-intl"
import { bookingCopy, fmtChip, fmtTime } from "./copy"

/* ====================================================================
   CHOIX DU CRÉNEAU : une rangée de jours, puis les heures libres du jour choisi
   ==================================================================== */

export type Slot = { start: string; end: string; left: number }
type Day = { date: string; slots: Slot[] }

const WINDOW = 14

const todayBrussels = () => new Intl.DateTimeFormat("en-CA", { timeZone: "Europe/Brussels", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date())
const plus = (date: string, n: number) => {
  const [y, m, d] = date.split("-").map(Number)
  return new Date(Date.UTC(y, m - 1, d + n)).toISOString().slice(0, 10)
}

export default function SlotPicker({
  serviceId,
  ignore,
  capacity = 1,
  selected,
  onPick,
}: {
  serviceId: string
  ignore?: string
  capacity?: number
  selected: Slot | null
  onPick: (s: Slot) => void
}) {
  const locale = useLocale()
  const c = bookingCopy(locale)
  const [days, setDays] = useState<Day[]>([])
  const [lastDate, setLastDate] = useState<string | null>(null)
  const [loading, setLoading] = useState(true)
  const [day, setDay] = useState<string | null>(null)
  const [error, setError] = useState(false)

  async function load(from: string, append: boolean) {
    setLoading(true)
    setError(false)
    try {
      const q = new URLSearchParams({ service: serviceId, from, days: String(WINDOW) })
      if (ignore) q.set("ignore", ignore)
      const r = await fetch(`/api/booking/slots?${q}`, { cache: "no-store" })
      const j = await r.json()
      if (!r.ok) throw new Error()
      setLastDate(j.lastDate ?? null)
      setDays((prev) => (append ? [...prev, ...(j.days as Day[])] : (j.days as Day[])))
      if (!append) {
        const first = (j.days as Day[]).find((d) => d.slots.length > 0)
        setDay(first?.date ?? null)
      }
    } catch {
      setError(true)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    setDays([])
    setDay(null)
    load(todayBrussels(), false)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [serviceId, ignore])

  const current = useMemo(() => days.find((d) => d.date === day) ?? null, [days, day])
  const nextFrom = days.length ? plus(days[days.length - 1].date, 1) : null
  const canMore = !!nextFrom && (!lastDate || nextFrom <= lastDate)
  const anyFree = days.some((d) => d.slots.length > 0)

  return (
    <div>
      <div className="no-scrollbar -mx-[4.5%] flex gap-2 overflow-x-auto px-[4.5%] pb-1 sm:mx-0 sm:px-0">
        {days.map((d) => {
          const ch = fmtChip(d.date, locale)
          const on = d.date === day
          const free = d.slots.length > 0
          return (
            <button
              key={d.date}
              type="button"
              disabled={!free}
              onClick={() => setDay(d.date)}
              aria-pressed={on}
              className={`flex w-[58px] shrink-0 cursor-pointer flex-col items-center rounded-2xl border py-2.5 transition disabled:cursor-not-allowed ${
                on ? "border-foreground bg-foreground text-background" : free ? "border-foreground/20" : "border-transparent opacity-30"
              }`}
            >
              <span className="text-[10px] uppercase tracking-[0.12em]">{ch.wd}</span>
              <span className="mt-0.5 text-lg font-semibold leading-none">{ch.day}</span>
              <span className="mt-0.5 text-[10px] opacity-70">{ch.month}</span>
            </button>
          )
        })}
        {canMore && (
          <button
            type="button"
            onClick={() => nextFrom && load(nextFrom, true)}
            disabled={loading}
            className="flex shrink-0 cursor-pointer items-center rounded-2xl border border-dashed border-foreground/25 px-4 text-xs opacity-70"
          >
            {c.more} →
          </button>
        )}
      </div>

      <div className="mt-5 min-h-[88px]">
        {loading && days.length === 0 ? (
          <p className="text-sm opacity-60">{c.loading}</p>
        ) : error ? (
          <p className="text-sm text-red-500">{c.error}</p>
        ) : !anyFree && !canMore ? (
          <p className="text-sm opacity-60">{c.noSlots}</p>
        ) : !anyFree ? (
          <p className="text-sm opacity-60">{c.noSlots}</p>
        ) : current && current.slots.length > 0 ? (
          <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
            {current.slots.map((s) => {
              const on = selected?.start === s.start
              return (
                <button
                  key={s.start}
                  type="button"
                  onClick={() => onPick(s)}
                  aria-pressed={on}
                  className={`flex cursor-pointer flex-col items-center rounded-2xl border py-3 text-sm transition active:scale-[0.97] ${
                    on ? "border-foreground bg-foreground text-background" : "border-foreground/20 hover:border-foreground/60"
                  }`}
                >
                  <span className="font-medium tabular-nums">{fmtTime(s.start, locale)}</span>
                  {capacity > 1 && <span className="mt-0.5 text-[10px] opacity-70">{c.places(s.left)}</span>}
                </button>
              )
            })}
          </div>
        ) : (
          <p className="text-sm opacity-60">{c.noSlotsDay}</p>
        )}
      </div>
    </div>
  )
}
