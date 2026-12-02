"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useLocale } from "next-intl"
import { CalendarPlus } from "lucide-react"
import SlotPicker, { type Slot } from "@/components/Booking/SlotPicker"
import { bookingCopy, fmtDay, fmtTime } from "@/components/Booking/copy"

/* Lien « Gérer mon rendez-vous » : voir, ajouter au calendrier, déplacer, annuler */

type Appt = {
  id: string
  token: string
  start_at: string
  status: string
  first_name: string | null
  service: { id: string; name: string } | null
  product: { name: string; slug: string } | null
}

export default function ManageClient({ token }: { token: string }) {
  const locale = useLocale()
  const c = bookingCopy(locale)
  const [appt, setAppt] = useState<Appt | null>(null)
  const [state, setState] = useState<"loading" | "ok" | "missing">("loading")
  const [moving, setMoving] = useState(false)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [busy, setBusy] = useState(false)
  const [note, setNote] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fetch(`/api/booking/manage/${token}`, { cache: "no-store" })
      .then(async (r) => {
        if (!r.ok) throw new Error()
        const j = await r.json()
        setAppt(j.appointment)
        setState("ok")
      })
      .catch(() => setState("missing"))
  }, [token])

  async function act(body: Record<string, unknown>, ok: string) {
    setBusy(true)
    setError(null)
    try {
      const r = await fetch(`/api/booking/manage/${token}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) })
      const j = await r.json().catch(() => null)
      if (r.status === 409) {
        setError(j?.error === "locked" ? c.locked : c.full)
        return
      }
      if (!r.ok) throw new Error()
      if (j?.appointment) {
        setAppt(j.appointment)
        // le rendez-vous déplacé a un nouveau lien
        if (j.appointment.token && j.appointment.token !== token) window.history.replaceState(null, "", `/rendez-vous/gerer/${j.appointment.token}`)
      }
      setMoving(false)
      setSlot(null)
      setNote(ok)
    } catch {
      setError(c.error)
    } finally {
      setBusy(false)
    }
  }

  if (state === "loading") return <main className="min-h-screen pt-44 text-center text-sm opacity-60">{c.loading}</main>
  if (state === "missing" || !appt) {
    return (
      <main className="mx-auto w-11/12 max-w-xl pb-28 pt-32 sm:pt-44">
        <p className="text-base">{c.notFound}</p>
        <Link href="/rendez-vous" className="mt-6 inline-block text-sm underline underline-offset-4">
          {c.bookAgain}
        </Link>
      </main>
    )
  }

  const editable = appt.status === "confirmed" && Date.parse(appt.start_at) > Date.now()

  return (
    <main className="mx-auto w-11/12 max-w-xl pb-28 pt-32 sm:pt-44">
      <p className="font-info text-[11px] uppercase tracking-[0.16em] opacity-60">{c.manageTitle}</p>
      <div className="mt-4 rounded-3xl border border-foreground/15 p-5">
        <div className="flex items-start justify-between gap-3">
          <p className="text-lg font-medium">{appt.service?.name}</p>
          <span className="rounded-full bg-foreground/10 px-2.5 py-1 text-[11px]">{c.status[appt.status] ?? appt.status}</span>
        </div>
        <p className="mt-1 text-sm capitalize">{fmtDay(appt.start_at, locale)}</p>
        <p className="text-sm">{fmtTime(appt.start_at, locale)}</p>
        {appt.product && <p className="mt-2 text-xs opacity-60">{appt.product.name}</p>}
      </div>

      {note && <p className="mt-4 rounded-2xl bg-foreground/[0.06] p-4 text-sm">{note}</p>}
      {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

      {editable && !moving && (
        <div className="mt-6 flex flex-col gap-2.5">
          <a href={`/api/booking/ics/${appt.token}`} className="flex h-12 items-center justify-center gap-2 rounded-full bg-foreground text-sm font-medium text-background">
            <CalendarPlus size={17} strokeWidth={1.75} />
            {c.addCal}
          </a>
          <button type="button" onClick={() => setMoving(true)} className="h-12 cursor-pointer rounded-full border border-foreground/25 text-sm font-medium">
            {c.move}
          </button>
          <button
            type="button"
            disabled={busy}
            onClick={() => window.confirm(c.cancelConfirm) && act({ action: "cancel" }, c.cancelled)}
            className="h-12 cursor-pointer rounded-full text-sm text-red-500 disabled:opacity-40"
          >
            {c.cancel}
          </button>
        </div>
      )}

      {editable && moving && appt.service && (
        <section className="mt-8">
          <p className="mb-4 text-sm font-medium">{c.moveTitle}</p>
          <SlotPicker serviceId={appt.service.id} ignore={appt.id} selected={slot} onPick={setSlot} />
          <div className="mt-6 flex gap-2.5">
            <button
              type="button"
              disabled={!slot || busy}
              onClick={() => slot && act({ action: "move", start: slot.start }, c.moved)}
              className="h-12 flex-1 cursor-pointer rounded-full bg-foreground text-sm font-medium text-background disabled:opacity-40"
            >
              {busy ? c.sending : c.move}
            </button>
            <button type="button" onClick={() => setMoving(false)} className="h-12 cursor-pointer rounded-full border border-foreground/25 px-6 text-sm">
              ✕
            </button>
          </div>
        </section>
      )}

      {!editable && (
        <Link href="/rendez-vous" className="mt-8 inline-block text-sm underline underline-offset-4">
          {c.bookAgain}
        </Link>
      )}
    </main>
  )
}
