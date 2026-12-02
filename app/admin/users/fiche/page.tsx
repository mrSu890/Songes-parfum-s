"use client"

import { Suspense, useEffect, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { ArrowLeft, CalendarPlus, Heart, Mail, MailX, Phone, Save, X } from "lucide-react"
import { AdminButton, ApptStatusBadge, EmptyState, PageHeader, Panel, Skeleton } from "@/components/Admin/ui/kit"
import { inputClass } from "@/components/Admin/ui/controls"
import { api, errorMessage, formatDate, notify } from "@/lib/adminApi"
import ApptSheet from "@/components/Admin/Appointments/ApptSheet"
import { type AdminAppt, dayShort, hhmm } from "@/components/Admin/Appointments/shared"

/* ====================================================================
   FICHE CLIENT : pour préparer un rendez-vous
   rendez-vous passés et à venir · liste « à essayer » · parfums aimés · notes · newsletter
   ==================================================================== */

type Fiche = {
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  hasAccount: boolean
  since: string | null
  subscribed: boolean
  appointments: AdminAppt[]
  tryList: { id: number; name: string; slug: string; image: string | null; added_at: string }[]
  liked: { id: number; name: string }[]
  notes: string
  notesUpdatedAt: string | null
}

function FicheInner() {
  const email = useSearchParams()?.get("email") ?? ""
  const [f, setF] = useState<Fiche | null>(null)
  const [err, setErr] = useState<string | null>(null)
  const [notes, setNotes] = useState("")
  const [liked, setLiked] = useState<{ id: number; name: string }[]>([])
  const [all, setAll] = useState<{ id: number; name: string }[]>([])
  const [busy, setBusy] = useState(false)
  const [openId, setOpenId] = useState<string | null>(null)

  async function load() {
    try {
      const r = await api.get<Fiche>(`/api/admin/customers/fiche?email=${encodeURIComponent(email)}`)
      setF(r)
      setNotes(r.notes)
      setLiked(r.liked)
    } catch (e) {
      setErr(errorMessage(e))
    }
  }

  useEffect(() => {
    if (!email) return
    load()
    api.get<{ products: { id: number; name: string }[] }>("/api/admin/products").then((r) => setAll(r.products)).catch(() => {})
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [email])

  async function saveFiche(next?: { liked?: { id: number; name: string }[] }) {
    setBusy(true)
    try {
      const l = next?.liked ?? liked
      await api.put("/api/admin/customers/fiche", { email, notes, liked_product_ids: l.map((p) => p.id) })
      setF((x) => (x ? { ...x, notes, liked: l } : x))
      notify.success("Fiche enregistrée")
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  if (!email) return <EmptyState title="Aucun client choisi" />
  if (err) return <p className="rounded-xl bg-[#fdeeee] p-3 text-sm text-[#9b1c1c]">{err}</p>
  if (!f) return <Skeleton className="h-64" />

  const name = [f.first_name, f.last_name].filter(Boolean).join(" ") || f.email
  const now = Date.now()
  const upcoming = f.appointments.filter((a) => a.status === "confirmed" && Date.parse(a.start_at) >= now).reverse()
  const past = f.appointments.filter((a) => !upcoming.includes(a))
  const visits = f.appointments.filter((a) => a.status === "honored").length
  const noShows = f.appointments.filter((a) => a.status === "no_show").length

  const ApptLine = ({ a }: { a: AdminAppt }) => (
    <li>
      <button type="button" onClick={() => setOpenId(a.id)} className="flex w-full cursor-pointer items-center gap-3 px-1 py-2.5 text-left">
        <span className="w-28 shrink-0 text-xs capitalize text-[#3d3a35]">
          {dayShort(a.start_at)} · {hhmm(a.start_at)}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm">{[a.service, a.product].filter(Boolean).join(" · ")}</span>
        <ApptStatusBadge status={a.status} />
      </button>
      {a.staff_note && <p className="mb-2 ml-1 whitespace-pre-line rounded-xl bg-[#faf8f5] p-2 text-xs text-[#3d3a35]">{a.staff_note}</p>}
    </li>
  )

  return (
    <>
      <div className="mb-4">
        <AdminButton href="/admin/users" variant="ghost" icon={ArrowLeft}>
          Clients
        </AdminButton>
      </div>
      <PageHeader title={name} />

      <div className="-mt-5 mb-6 flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-[#6b6760]">
        <span>{f.email}</span>
        {f.phone && <span>{f.phone}</span>}
        <span className="flex items-center gap-1">{f.subscribed ? <Mail size={14} className="text-[#34c759]" /> : <MailX size={14} />} {f.subscribed ? "Inscrit·e à la newsletter" : "Pas inscrit·e"}</span>
        <span>{f.hasAccount ? "A un compte" : "Sans compte"}</span>
        {f.since && <span>Depuis le {formatDate(f.since)}</span>}
      </div>

      <div className="mb-6 flex flex-wrap gap-2">
        {f.phone && (
          <AdminButton href={`tel:${f.phone.replace(/\s/g, "")}`} icon={Phone}>
            Appeler
          </AdminButton>
        )}
        <AdminButton href={`mailto:${f.email}`} icon={Mail}>
          Écrire
        </AdminButton>
        <AdminButton href="/admin/agenda" icon={CalendarPlus}>
          Agenda
        </AdminButton>
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <Panel title={`Rendez-vous (${visits} visite${visits > 1 ? "s" : ""}${noShows ? ` · ${noShows} absence${noShows > 1 ? "s" : ""}` : ""})`}>
          {f.appointments.length === 0 ? (
            <EmptyState title="Aucun rendez-vous" />
          ) : (
            <>
              {upcoming.length > 0 && (
                <>
                  <p className="mb-1 text-xs font-medium text-[#3d3a35]">À venir</p>
                  <ul className="mb-4 divide-y divide-[#f0ece5]">{upcoming.map((a) => <ApptLine key={a.id} a={a} />)}</ul>
                </>
              )}
              {past.length > 0 && (
                <>
                  <p className="mb-1 text-xs font-medium text-[#3d3a35]">Passés</p>
                  <ul className="divide-y divide-[#f0ece5]">{past.map((a) => <ApptLine key={a.id} a={a} />)}</ul>
                </>
              )}
            </>
          )}
        </Panel>

        <Panel title="Notes sur le client" description="Goûts, allergies, budget, cadeaux… visible seulement par l'équipe.">
          <textarea className={`${inputClass} min-h-[160px]`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Ex. aime les boisés et l'iris, n'aime pas les notes sucrées. Cherche un cadeau pour sa sœur en mai." />
          <div className="mt-3 flex items-center justify-between gap-3">
            <span className="text-xs text-[#9a948a]">{f.notesUpdatedAt ? `Modifié le ${formatDate(f.notesUpdatedAt)}` : ""}</span>
            <AdminButton variant="primary" icon={Save} disabled={busy || notes === f.notes} onClick={() => saveFiche()}>
              Enregistrer
            </AdminButton>
          </div>
        </Panel>

        <Panel title={`À essayer (${f.tryList.length})`} description="Les parfums que le client a mis dans sa liste sur le site.">
          {!f.hasAccount ? (
            <p className="text-sm text-[#9a948a]">Le client n&apos;a pas de compte : pas de liste.</p>
          ) : f.tryList.length === 0 ? (
            <p className="text-sm text-[#9a948a]">Liste vide.</p>
          ) : (
            <ul className="space-y-2">
              {f.tryList.map((p) => (
                <li key={p.id} className="flex items-center gap-3">
                  {p.image ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={p.image} alt="" className="h-11 w-11 rounded-xl object-cover" />
                  ) : (
                    <span className="h-11 w-11 rounded-xl bg-[#f3f0ea]" />
                  )}
                  <Link href={`/admin/catalog/${p.id}`} style={{ color: "#171717" }} className="min-w-0 flex-1 truncate text-sm font-medium">
                    {p.name}
                  </Link>
                  <span className="text-xs text-[#9a948a]">{formatDate(p.added_at)}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <Panel title="Parfums aimés" description="Ceux qui ont plu en boutique (à noter après la visite).">
          <div className="flex flex-wrap gap-2">
            {liked.length === 0 && <p className="text-sm text-[#9a948a]">Aucun pour l&apos;instant.</p>}
            {liked.map((p) => (
              <span key={p.id} className="inline-flex items-center gap-1.5 rounded-full bg-[#fbe3ea] px-3 py-1.5 text-sm text-[#7a2a44]">
                <Heart size={13} /> {p.name}
                <button
                  type="button"
                  aria-label="Retirer"
                  className="cursor-pointer opacity-60"
                  onClick={() => {
                    const next = liked.filter((x) => x.id !== p.id)
                    setLiked(next)
                    saveFiche({ liked: next })
                  }}
                >
                  <X size={13} />
                </button>
              </span>
            ))}
          </div>
          <select
            className={`${inputClass} mt-3`}
            value=""
            onChange={(e) => {
              const id = Number(e.target.value)
              const p = all.find((x) => x.id === id)
              if (!p || liked.some((x) => x.id === id)) return
              const next = [...liked, { id: p.id, name: p.name }]
              setLiked(next)
              saveFiche({ liked: next })
            }}
          >
            <option value="">+ Ajouter un parfum aimé</option>
            {all
              .filter((p) => !liked.some((x) => x.id === p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </Panel>
      </div>

      <ApptSheet id={openId} onClose={() => setOpenId(null)} onChanged={() => load()} />
    </>
  )
}

export default function FichePage() {
  return (
    <Suspense>
      <FicheInner />
    </Suspense>
  )
}
