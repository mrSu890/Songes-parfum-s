"use client"

import { useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Check, ChevronDown, Copy, MousePointerClick, X, Heart, Mail, MailX, Search, Sparkles, TrendingDown, UserPlus, CalendarDays, type LucideIcon } from "lucide-react"
import { AdminButton, ApptStatusBadge, Badge, EmptyState, IconTile, PageHeader, Panel, Skeleton, type TileTone } from "@/components/Admin/ui/kit"
import { api, errorMessage, formatDate, notify } from "@/lib/adminApi"

type Segment = "loyal" | "new" | "risk" | "prospect"
type Customer = {
  email: string
  name: string | null
  phone: string | null
  hasAccount: boolean
  subscribed: boolean
  appointments: { id: string; start_at: string; status: string; service: string | null; product: string | null }[]
  visits: number
  noShows: number
  lastVisitAt: string | null
  nextAppointmentAt: string | null
  tryCount: number
  firstSeen: string | null
  segment: Segment
}

// Une icône + une couleur par groupe (les mêmes partout dans l'admin)
const SEG: Record<Segment, { label: string; hint: string; icon: LucideIcon; tone: TileTone }> = {
  loyal: { label: "Fidèles", hint: "Au moins 2 visites", icon: Heart, tone: "pink" },
  new: { label: "Venus une fois", hint: "1 visite, il y a moins de 4 mois", icon: Sparkles, tone: "green" },
  risk: { label: "À relancer", hint: "Plus de visite depuis 4 mois", icon: TrendingDown, tone: "orange" },
  prospect: { label: "Jamais venus", hint: "Compte ou newsletter, pas encore de visite", icon: UserPlus, tone: "blue" },
}
const ORDER: Segment[] = ["loyal", "new", "risk", "prospect"]
const when = (iso: string) => new Date(iso).toLocaleString("fr-BE", { timeZone: "Europe/Brussels", day: "numeric", month: "short", year: "2-digit", hour: "2-digit", minute: "2-digit" })

export default function CustomersPage() {
  const [list, setList] = useState<Customer[] | null>(null)
  const [err, setErr] = useState("")
  const [q, setQ] = useState("")
  const [seg, setSeg] = useState<Segment | "all">("all")
  const [open, setOpen] = useState<string | null>(null)
  const [selecting, setSelecting] = useState(false)
  const [picked, setPicked] = useState<string[]>([])

  useEffect(() => {
    api.get<{ customers: Customer[] }>("/api/admin/customers").then((r) => setList(r.customers)).catch((e) => setErr(errorMessage(e)))
  }, [])

  const counts = useMemo(() => {
    const m: Record<string, number> = {}
    for (const c of list ?? []) m[c.segment] = (m[c.segment] ?? 0) + 1
    return m
  }, [list])

  const shown = useMemo(() => {
    const s = q.trim().toLowerCase()
    return (list ?? []).filter((c) => (seg === "all" || c.segment === seg) && (!s || c.email.includes(s) || (c.name ?? "").toLowerCase().includes(s) || (c.phone ?? "").replace(/\s/g, "").includes(s.replace(/\s/g, ""))))
  }, [list, q, seg])

  return (
    <>
      <PageHeader title="Clients" actions={<AdminButton icon={selecting ? X : MousePointerClick} onClick={() => { setSelecting((v) => !v); setPicked([]) }}>{selecting ? "Terminer" : "Sélectionner"}</AdminButton>} />
      {err && <p className="mb-4 rounded-xl bg-[#fdeeee] p-3 text-sm text-[#9b1c1c]">{err}</p>}

      <div className="mb-4 grid grid-cols-2 gap-3 lg:grid-cols-4">
        {ORDER.map((k) => {
          const s = SEG[k]
          const on = seg === k
          return (
            <button key={k} type="button" title={s.hint} onClick={() => setSeg(on ? "all" : k)} className={`flex items-center gap-3 rounded-2xl bg-white p-3 text-left ring-1 transition ${on ? "ring-2 ring-[#171717]" : "ring-[#e9e5df] hover:ring-[#171717]/40"}`}>
              <IconTile icon={s.icon} tone={s.tone} size={34} />
              <span>
                <span className="block text-lg font-semibold leading-none">{list ? counts[k] ?? 0 : "–"}</span>
                <span className="text-xs text-[#7a756d]">{s.label}</span>
              </span>
            </button>
          )
        })}
      </div>

      <div className="relative mb-4">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9a948a]" />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Rechercher un nom, un e-mail, un téléphone" className="w-full rounded-xl bg-white py-2.5 pl-10 pr-3 text-[15px] ring-1 ring-[#e0dbd3] outline-none focus:ring-[#171717]" />
      </div>

      <Panel padded={false}>
        {!list ? (
          <div className="space-y-3 p-4">{[0, 1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : shown.length === 0 ? (
          <div className="p-4"><EmptyState title="Aucun client" /></div>
        ) : (
          <ul className="divide-y divide-[#f0ece5]">
            {shown.map((c) => {
              const s = SEG[c.segment]
              const isOpen = open === c.email
              return (
                <li key={c.email}>
                  <button type="button" onClick={() => (selecting ? setPicked((l) => (l.includes(c.email) ? l.filter((x) => x !== c.email) : [...l, c.email])) : setOpen(isOpen ? null : c.email))} className="flex w-full items-center gap-3 px-4 py-3 text-left">
                    {selecting && <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full border ${picked.includes(c.email) ? "border-[#171717] bg-[#171717] text-white" : "border-[#cfc9be] text-transparent"}`}><Check size={14} /></span>}
                    <IconTile icon={s.icon} tone={s.tone} size={30} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{c.name ?? c.email}</span>
                      {c.name && <span className="block truncate text-xs text-[#9a948a]">{c.email}</span>}
                    </span>
                    {c.subscribed ? <Mail size={15} className="text-[#34c759]" aria-label="Inscrit à la newsletter" /> : <MailX size={15} className="text-[#c9c4ba]" aria-label="Pas inscrit" />}
                    <span className="w-16 text-right text-xs text-[#7a756d]">{c.visits ? `${c.visits} visite${c.visits > 1 ? "s" : ""}` : "–"}</span>
                    <ChevronDown size={16} className={`text-[#9a948a] transition ${isOpen ? "rotate-180" : ""}`} />
                  </button>
                  {isOpen && (
                    <div className="space-y-3 bg-[#faf8f5] px-4 pb-4 pt-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6b6760]">
                        <Badge tone="neutral">{s.label}</Badge>
                        {c.nextAppointmentAt && <span>Prochain : {when(c.nextAppointmentAt)}</span>}
                        {c.lastVisitAt && <span>· dernière visite le {formatDate(c.lastVisitAt)}</span>}
                        {c.noShows > 0 && <span>· {c.noShows} absence(s)</span>}
                        {c.tryCount > 0 && <span>· {c.tryCount} à essayer</span>}
                        {c.hasAccount && <span>· a un compte</span>}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        <AdminButton href={`/admin/users/fiche?email=${encodeURIComponent(c.email)}`} variant="primary">Ouvrir la fiche</AdminButton>
                        <AdminButton href={`mailto:${c.email}`}>Écrire</AdminButton>
                        {c.phone && <AdminButton href={`tel:${c.phone.replace(/\s/g, "")}`}>Appeler</AdminButton>}
                      </div>
                      {c.appointments.length > 0 ? (
                        <ul className="divide-y divide-[#ece7df] rounded-xl bg-white ring-1 ring-[#ece7df]">
                          {c.appointments.slice(0, 6).map((o) => (
                            <li key={o.id}>
                              <Link href={`/admin/appointments?open=${o.id}`} style={{ color: "inherit" }} className="flex items-center gap-3 px-3 py-2.5">
                                <CalendarDays size={14} className="text-[#9a948a]" />
                                <span className="min-w-0 flex-1 truncate text-xs text-[#3d3a35]">{when(o.start_at)}{o.service ? ` · ${o.service}` : ""}</span>
                                <ApptStatusBadge status={o.status} />
                              </Link>
                            </li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-xs text-[#9a948a]">Aucun rendez-vous.</p>
                      )}
                    </div>
                  )}
                </li>
              )
            })}
          </ul>
        )}
      </Panel>
      <p className="mt-3 text-xs text-[#9a948a]">{shown.length} client(s) · Touche un groupe pour filtrer.</p>

      {selecting && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e9e5df] bg-white/95 px-4 py-3 backdrop-blur">
          <div className="mx-auto flex max-w-5xl flex-wrap items-center gap-2">
            <button type="button" className="text-sm underline" onClick={() => setPicked(picked.length === shown.length ? [] : shown.map((c) => c.email))}>{picked.length === shown.length && shown.length > 0 ? "Tout désélectionner" : "Tout sélectionner"}</button>
            <span className="mr-auto text-sm text-[#7a756d]">{picked.length} choisi(s)</span>
            <AdminButton icon={Copy} variant="primary" disabled={!picked.length} onClick={async () => { const t = picked.join(", "); try { await navigator.clipboard.writeText(t); notify.success("E-mails copiés") } catch { window.prompt("Copie les e-mails :", t) } }}>Copier les e-mails</AdminButton>
          </div>
        </div>
      )}
    </>
  )
}
