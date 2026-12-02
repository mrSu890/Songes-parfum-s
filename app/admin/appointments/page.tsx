"use client"

import { Suspense, useCallback, useEffect, useMemo, useState } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { CalendarCog, CalendarDays, Plus, Search } from "lucide-react"
import { AdminButton, ApptStatusBadge, EmptyState, PageHeader, Panel, Skeleton } from "@/components/Admin/ui/kit"
import { api, errorMessage } from "@/lib/adminApi"
import ApptSheet from "@/components/Admin/Appointments/ApptSheet"
import NewApptSheet from "@/components/Admin/Appointments/NewApptSheet"
import { type AdminAppt, dayShort, hhmm } from "@/components/Admin/Appointments/shared"

/* ====================================================================
   RENDEZ-VOUS : liste (à venir / passés / tous), recherche, statut
   ==================================================================== */

type Scope = "upcoming" | "past" | "all"
const SCOPES: [Scope, string][] = [
  ["upcoming", "À venir"],
  ["past", "Passés"],
  ["all", "Tous"],
]
const STATUSES: [string, string][] = [
  ["", "Tous les statuts"],
  ["confirmed", "Confirmés"],
  ["honored", "Honorés"],
  ["no_show", "Absents"],
  ["cancelled", "Annulés"],
]

function AppointmentsInner() {
  const router = useRouter()
  const params = useSearchParams()
  const [scope, setScope] = useState<Scope>("upcoming")
  const [status, setStatus] = useState("")
  const [q, setQ] = useState("")
  const [list, setList] = useState<AdminAppt[] | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [openId, setOpenId] = useState<string | null>(params?.get("open") ?? null)
  const [adding, setAdding] = useState(false)

  const load = useCallback(async () => {
    setList(null)
    try {
      const qs = new URLSearchParams({ scope })
      if (status) qs.set("status", status)
      const r = await api.get<{ appointments: AdminAppt[] }>(`/api/admin/appointments?${qs}`)
      setList(r.appointments)
      setError(null)
    } catch (e) {
      setError(errorMessage(e))
    }
  }, [scope, status])

  useEffect(() => {
    load()
  }, [load])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (list ?? []).filter((a) => !s || `${a.name ?? ""} ${a.email} ${a.phone ?? ""}`.toLowerCase().includes(s))
  }, [list, q])

  // regroupés par jour
  const groups = useMemo(() => {
    const m = new Map<string, AdminAppt[]>()
    for (const a of shown) {
      const k = dayShort(a.start_at)
      m.set(k, [...(m.get(k) ?? []), a])
    }
    return [...m.entries()]
  }, [shown])

  const close = () => {
    setOpenId(null)
    if (params?.get("open")) router.replace("/admin/appointments")
  }

  return (
    <>
      <PageHeader
        title="Rendez-vous"
        actions={
          <>
            <AdminButton href="/admin/agenda" icon={CalendarDays}>
              Agenda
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

      <div className="mb-4 flex flex-wrap items-center gap-2">
        <div className="flex gap-1 rounded-full bg-white p-1 ring-1 ring-[#e0dbd3]">
          {SCOPES.map(([id, l]) => (
            <button key={id} type="button" onClick={() => setScope(id)} className={`cursor-pointer rounded-full px-3.5 py-1.5 text-sm ${scope === id ? "bg-[#171717] text-white" : ""}`}>
              {l}
            </button>
          ))}
        </div>
        <select value={status} onChange={(e) => setStatus(e.target.value)} className="h-10 rounded-full border border-[#e0dbd3] bg-white px-4 text-sm outline-none">
          {STATUSES.map(([id, l]) => (
            <option key={id} value={id}>
              {l}
            </option>
          ))}
        </select>
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a948a]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un nom, un e-mail, un téléphone" className="w-full rounded-xl bg-white py-2.5 pl-10 pr-3 text-[15px] ring-1 ring-[#e0dbd3] outline-none focus:ring-[#171717]" />
      </div>

      {error && <p className="mb-4 rounded-xl bg-[#fdeeee] p-3 text-sm text-[#9b1c1c]">{error}</p>}

      <Panel padded={false}>
        {!list ? (
          <div className="space-y-3 p-4">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : shown.length === 0 ? (
          <div className="p-4">
            <EmptyState title="Aucun rendez-vous" description={scope === "upcoming" ? "Les réservations faites sur le site apparaîtront ici." : undefined} />
          </div>
        ) : (
          <div>
            {groups.map(([day, items]) => (
              <div key={day}>
                <p className="sticky top-[57px] z-10 border-b border-[#f0ece5] bg-[#faf8f5] px-4 py-2 text-xs font-medium capitalize text-[#6b6760]">{day}</p>
                <ul className="divide-y divide-[#f0ece5]">
                  {items.map((a) => (
                    <li key={a.id}>
                      <button type="button" onClick={() => setOpenId(a.id)} className="flex w-full cursor-pointer items-center gap-3 px-4 py-3 text-left hover:bg-[#faf8f5]">
                        <span className="w-12 shrink-0 text-sm font-semibold tabular-nums">{hhmm(a.start_at)}</span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-sm font-medium">{a.name ?? a.email}</span>
                          <span className="block truncate text-xs text-[#7a756d]">{[a.service, a.product].filter(Boolean).join(" · ")}</span>
                        </span>
                        <ApptStatusBadge status={a.status} />
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
        )}
      </Panel>

      <ApptSheet id={openId} onClose={close} onChanged={() => load()} />
      <NewApptSheet open={adding} onClose={() => setAdding(false)} onCreated={load} />
    </>
  )
}

export default function AppointmentsPage() {
  return (
    <Suspense>
      <AppointmentsInner />
    </Suspense>
  )
}
