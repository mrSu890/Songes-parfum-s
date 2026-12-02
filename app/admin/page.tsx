"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CalendarCheck, CalendarDays, Droplets, Heart, Mail, Plus, UserPlus, Users } from "lucide-react"
import { AdminButton, EmptyState, PageHeader, Panel, Skeleton, StatCard } from "@/components/Admin/ui/kit"
import { api, errorMessage } from "@/lib/adminApi"

/* ====================================================================
   APERÇU : la journée en boutique, la semaine, et les tendances
   ==================================================================== */

type Day = { date: string; count: number }
type Appt = { id: string; start_at: string; end_at: string; status: string; name: string; service: string | null; product: string | null }

type Stats = {
  today: Appt[]
  upcoming: Appt[]
  next7: number
  honored30: number
  noShow30: number
  cancelled30: number
  showRate: number | null
  perfumes: number
  newAccounts30: number
  subscribers: number
  topPerfumes: { productId: number; name: string; image: string | null; count: number }[]
  days: Day[]
}

const TZ = "Europe/Brussels"
const hour = (iso: string) => new Date(iso).toLocaleTimeString("fr-BE", { timeZone: TZ, hour: "2-digit", minute: "2-digit" })
const dayLabel = (iso: string) => new Date(iso).toLocaleDateString("fr-BE", { timeZone: TZ, weekday: "short", day: "numeric", month: "short" })
const shortDay = (key: string) => {
  const [, m, d] = key.split("-")
  return `${Number(d)}/${Number(m)}`
}

/* Graphique : rendez-vous par jour, 30 jours */
function VisitsChart({ days }: { days: Day[] }) {
  const [active, setActive] = useState<number | null>(null)
  const W = 640
  const H = 170
  const P = { top: 10, right: 8, bottom: 24, left: 28 }
  const max = Math.max(4, ...days.map((d) => d.count))
  const innerW = W - P.left - P.right
  const innerH = H - P.top - P.bottom
  const slot = innerW / days.length
  const barW = Math.min(14, slot - 4)
  const cur = active !== null ? days[active] : null

  return (
    <div>
      <p className="mb-3 min-h-[20px] text-xs text-[#7a756d]">
        {cur ? (
          <>
            <span className="font-medium text-[#171717]">{shortDay(cur.date)}</span> · {cur.count} rendez-vous
          </>
        ) : (
          `${days.reduce((s, d) => s + d.count, 0)} rendez-vous sur 30 jours`
        )}
      </p>
      <svg viewBox={`0 0 ${W} ${H}`} className="h-auto w-full" role="img" aria-label="Rendez-vous par jour sur 30 jours" onMouseLeave={() => setActive(null)}>
        {[0, Math.round(max / 2), max].map((t) => {
          const y = P.top + innerH - (t / max) * innerH
          return (
            <g key={t}>
              <line x1={P.left} x2={W - P.right} y1={y} y2={y} stroke="#e9e5df" />
              <text x={P.left - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#9a948a">
                {t}
              </text>
            </g>
          )
        })}
        {days.map((d, i) => {
          const h = Math.max(d.count > 0 ? 3 : 2, (d.count / max) * innerH)
          const x = P.left + i * slot + (slot - barW) / 2
          return (
            <g key={d.date}>
              <rect x={x} y={P.top + innerH - h} width={barW} height={h} rx={Math.min(3, barW / 2)} fill="#171717" opacity={d.count === 0 ? 0.15 : active !== null && active !== i ? 0.3 : 1} />
              <rect x={P.left + i * slot} y={P.top} width={slot} height={innerH} fill="transparent" onMouseEnter={() => setActive(i)} onClick={() => setActive(i)} />
            </g>
          )
        })}
        {days.map((d, i) =>
          i % 7 === days.length % 7 || i === days.length - 1 ? (
            <text key={d.date} x={P.left + i * slot + slot / 2} y={H - 6} textAnchor="middle" fontSize={11} fill="#9a948a">
              {shortDay(d.date)}
            </text>
          ) : null
        )}
      </svg>
    </div>
  )
}

function ApptRow({ a, showDay }: { a: Appt; showDay?: boolean }) {
  return (
    <Link href={`/admin/appointments?open=${a.id}`} style={{ color: "inherit" }} className="flex items-center gap-3 rounded-2xl px-3 py-2.5 hover:bg-[#faf8f5]">
      <span className="w-16 shrink-0 text-sm font-semibold tabular-nums">{hour(a.start_at)}</span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-medium">{a.name}</span>
        <span className="block truncate text-xs text-[#7a756d]">{[showDay ? dayLabel(a.start_at) : null, a.service, a.product].filter(Boolean).join(" · ")}</span>
      </span>
    </Link>
  )
}

export default function AdminHome() {
  const [stats, setStats] = useState<Stats | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    api
      .get<Stats>("/api/admin/stats")
      .then(setStats)
      .catch((e) => setError(errorMessage(e, "Impossible de charger l'aperçu")))
  }, [])

  const loading = !stats && !error

  return (
    <>
      <PageHeader
        title="Aperçu"
        actions={
          <>
            <AdminButton href="/admin/agenda" icon={CalendarDays}>
              Agenda
            </AdminButton>
            <AdminButton href="/admin/catalog/new" variant="primary" icon={Plus}>
              Nouveau parfum
            </AdminButton>
          </>
        }
      />

      {error && <div className="mb-6 rounded-2xl border border-[#f3c9c9] bg-[#fdeeee] px-4 py-3 text-sm text-[#7a1f1f]">{error}</div>}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
        <StatCard label="Aujourd'hui" value={stats?.today.length ?? 0} icon={CalendarCheck} tone="green" href="/admin/agenda" loading={loading} />
        <StatCard label="7 prochains jours" value={stats?.next7 ?? 0} icon={CalendarDays} tone="blue" href="/admin/appointments" loading={loading} />
        <StatCard
          label="Venus (30 j)"
          value={stats ? `${stats.honored30}${stats.showRate !== null ? ` · ${stats.showRate} %` : ""}` : 0}
          icon={Users}
          tone="purple"
          href="/admin/users"
          loading={loading}
        />
        <StatCard label="Inscrits newsletter" value={stats?.subscribers ?? 0} icon={Mail} tone="orange" href="/admin/newsletter" loading={loading} />
      </div>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="Aujourd'hui en boutique">
          {loading ? (
            <Skeleton className="h-24" />
          ) : stats && stats.today.length > 0 ? (
            <div className="-mx-3">{stats.today.map((a) => <ApptRow key={a.id} a={a} />)}</div>
          ) : (
            <EmptyState title="Aucun rendez-vous aujourd'hui" description="Les rendez-vous réservés sur le site apparaissent ici." />
          )}
        </Panel>

        <Panel title="Prochains rendez-vous">
          {loading ? (
            <Skeleton className="h-24" />
          ) : stats && stats.upcoming.length > 0 ? (
            <div className="-mx-3">{stats.upcoming.map((a) => <ApptRow key={a.id} a={a} showDay />)}</div>
          ) : (
            <EmptyState title="Rien de prévu cette semaine" />
          )}
        </Panel>
      </div>

      <Panel title="Rendez-vous par jour" className="mt-6">
        {stats ? <VisitsChart days={stats.days} /> : <Skeleton className="h-40" />}
        {stats && (
          <p className="mt-3 text-xs text-[#7a756d]">
            30 derniers jours : {stats.honored30} honoré(s), {stats.noShow30} absent(s), {stats.cancelled30} annulé(s).
          </p>
        )}
      </Panel>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Panel title="Parfums les plus « à essayer »">
          {stats && stats.topPerfumes.length > 0 ? (
            <ul className="space-y-2">
              {stats.topPerfumes.map((p) => (
                <li key={p.productId}>
                  <Link href={`/admin/catalog/${p.productId}`} style={{ color: "inherit" }} className="flex items-center gap-3 rounded-2xl p-1.5 hover:bg-[#faf8f5]">
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" className="h-11 w-11 rounded-xl object-cover" />
                    ) : (
                      <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#f3f0ea]">
                        <Droplets size={16} />
                      </span>
                    )}
                    <span className="min-w-0 flex-1 truncate text-sm font-medium">{p.name}</span>
                    <span className="flex items-center gap-1 text-xs text-[#7a756d]">
                      <Heart size={12} /> {p.count}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="Pas encore de liste" description="Quand les clients touchent le cœur d'un parfum, il apparaît ici." />
          )}
        </Panel>

        <Panel title="En bref">
          <ul className="space-y-3 text-sm">
            <li className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[#3d3a35]">
                <Droplets size={15} /> Parfums visibles
              </span>
              <Link href="/admin/catalog" className="font-medium">
                {stats?.perfumes ?? "—"}
              </Link>
            </li>
            <li className="flex items-center justify-between">
              <span className="flex items-center gap-2 text-[#3d3a35]">
                <UserPlus size={15} /> Nouveaux comptes (30 j)
              </span>
              <Link href="/admin/users" className="font-medium">
                {stats?.newAccounts30 ?? "—"}
              </Link>
            </li>
          </ul>
        </Panel>
      </div>
    </>
  )
}
