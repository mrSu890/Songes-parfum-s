"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { useLocale } from "next-intl"
import { bookingCopy, fmtDay, fmtTime } from "@/components/Booking/copy"

/* Mes rendez-vous : à venir (avec le lien pour gérer) puis passés */

type Appt = { id: string; token: string; start_at: string; status: string; service: { name: string } | null; product: { name: string } | null }

export default function UserAppointments() {
  const locale = useLocale()
  const c = bookingCopy(locale)
  const [list, setList] = useState<Appt[] | null>(null)

  useEffect(() => {
    fetch("/api/booking/mine", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : { appointments: [] }))
      .then((j) => setList(j.appointments ?? []))
      .catch(() => setList([]))
  }, [])

  if (!list) return <p className="text-sm font-light text-foreground/55">{c.loading}</p>

  const now = Date.now()
  const upcoming = list.filter((a) => a.status === "confirmed" && Date.parse(a.start_at) >= now).sort((a, b) => a.start_at.localeCompare(b.start_at))
  const past = list.filter((a) => !upcoming.includes(a))

  if (list.length === 0) {
    return (
      <div className="border-t border-foreground/15 pt-6">
        <p className="text-sm font-light text-foreground/55">—</p>
        <Link href="/rendez-vous" className="mt-4 inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm text-background">
          {c.title}
        </Link>
      </div>
    )
  }

  const Row = ({ a }: { a: Appt }) => (
    <li className="flex items-center gap-4 border-b border-foreground/10 py-4">
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium">{a.service?.name}</p>
        <p className="text-xs capitalize opacity-70">
          {fmtDay(a.start_at, locale)} · {fmtTime(a.start_at, locale)}
        </p>
        {a.product && <p className="text-xs opacity-50">{a.product.name}</p>}
      </div>
      {a.status === "confirmed" && Date.parse(a.start_at) >= now ? (
        <Link href={`/rendez-vous/gerer/${a.token}`} className="shrink-0 rounded-full border border-foreground/25 px-4 py-2 text-xs">
          {c.manage}
        </Link>
      ) : (
        <span className="shrink-0 text-xs opacity-60">{c.status[a.status] ?? a.status}</span>
      )}
    </li>
  )

  return (
    <div className="max-w-xl">
      {upcoming.length > 0 && (
        <ul className="border-t border-foreground/15">
          {upcoming.map((a) => (
            <Row key={a.id} a={a} />
          ))}
        </ul>
      )}
      {past.length > 0 && (
        <ul className="mt-10 border-t border-foreground/15 opacity-70">
          {past.map((a) => (
            <Row key={a.id} a={a} />
          ))}
        </ul>
      )}
      <Link href="/rendez-vous" className="mt-8 inline-flex h-11 items-center rounded-full bg-foreground px-5 text-sm text-background">
        {c.bookAgain}
      </Link>
    </div>
  )
}
