"use client"

import { useEffect, useState } from "react"
import Link from "next/link"
import { CalendarClock, Mail, MessageSquare, Phone, UserRound } from "lucide-react"
import { Modal, Toggle, inputClass } from "@/components/Admin/ui/controls"
import { AdminButton, ApptStatusBadge, Skeleton } from "@/components/Admin/ui/kit"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { type AdminAppt, brusselsDate, brusselsTime, dayLong, hhmm } from "./shared"

/* ====================================================================
   FICHE D'UN RENDEZ-VOUS (admin)
   Statut (honoré / absent / annulé), note sur le client, déplacer,
   appeler / écrire, et un résumé du client pour préparer le rendez-vous.
   ==================================================================== */

type Customer = { visits: number; noShows: number; notes: string | null; tryList: { id: number; name: string; slug: string }[] }

const STATUS_BTNS: { id: AdminAppt["status"]; label: string }[] = [
  { id: "confirmed", label: "Confirmé" },
  { id: "honored", label: "Honoré" },
  { id: "no_show", label: "Absent" },
  { id: "cancelled", label: "Annulé" },
]

export default function ApptSheet({ id, onClose, onChanged }: { id: string | null; onClose: () => void; onChanged: (a: AdminAppt) => void }) {
  const [appt, setAppt] = useState<AdminAppt | null>(null)
  const [customer, setCustomer] = useState<Customer | null>(null)
  const [note, setNote] = useState("")
  const [busy, setBusy] = useState(false)
  const [moving, setMoving] = useState(false)
  const [date, setDate] = useState("")
  const [time, setTime] = useState("")
  const [tell, setTell] = useState(true)

  useEffect(() => {
    if (!id) return
    setAppt(null)
    setCustomer(null)
    setMoving(false)
    api
      .get<{ appointment: AdminAppt; customer: Customer }>(`/api/admin/appointments/${id}`)
      .then((r) => {
        setAppt(r.appointment)
        setCustomer(r.customer)
        setNote(r.appointment.staff_note ?? "")
        setDate(brusselsDate(r.appointment.start_at))
        setTime(brusselsTime(r.appointment.start_at))
      })
      .catch((e) => notify.error(errorMessage(e)))
  }, [id])

  async function send(body: Record<string, unknown>, ok: string) {
    if (!appt) return false
    setBusy(true)
    try {
      const j = await api.patch<{ appointment: AdminAppt | null }>(`/api/admin/appointments/${appt.id}`, body)
      if (j?.appointment) {
        setAppt(j.appointment)
        onChanged(j.appointment)
      }
      notify.success(ok)
      return true
    } catch (e) {
      notify.error(errorMessage(e))
      return false
    } finally {
      setBusy(false)
    }
  }

  const future = appt ? Date.parse(appt.start_at) > Date.now() : false

  return (
    <Modal open={!!id} title={appt ? `${hhmm(appt.start_at)} · ${appt.name ?? appt.email}` : "Rendez-vous"} onClose={onClose}>
      {!appt ? (
        <div className="space-y-3">
          <Skeleton className="h-6 w-1/2" />
          <Skeleton className="h-24" />
        </div>
      ) : (
        <div className="space-y-6">
          <div>
            <div className="flex items-center gap-2">
              <ApptStatusBadge status={appt.status} />
              {appt.source === "admin" && <span className="text-xs text-[#9a948a]">ajouté par l&apos;équipe</span>}
            </div>
            <p className="mt-3 text-base font-semibold capitalize">{dayLong(appt.start_at)}</p>
            <p className="text-sm text-[#3d3a35]">
              {hhmm(appt.start_at)} – {hhmm(appt.end_at)} · {appt.service ?? "Prestation supprimée"}
            </p>
            {appt.product && <p className="mt-1 text-sm">Parfum : {appt.product}</p>}
            {appt.message && (
              <p className="mt-3 flex gap-2 whitespace-pre-line rounded-2xl bg-[#faf8f5] p-3 text-sm">
                <MessageSquare size={15} className="mt-0.5 shrink-0 text-[#9a948a]" />
                {appt.message}
              </p>
            )}
          </div>

          {/* statut */}
          <div>
            <p className="mb-2 text-xs font-medium text-[#3d3a35]">Statut</p>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {STATUS_BTNS.map((s) => (
                <button
                  key={s.id}
                  type="button"
                  disabled={busy || appt.status === s.id}
                  onClick={() => {
                    if (s.id === "cancelled" && !window.confirm(future && tell ? "Annuler et prévenir le client par e-mail ?" : "Annuler ce rendez-vous ?")) return
                    send({ status: s.id, notify: tell }, "Statut mis à jour")
                  }}
                  className={`cursor-pointer rounded-full px-3 py-2 text-sm ring-1 transition disabled:cursor-default ${
                    appt.status === s.id ? "bg-[#171717] text-white ring-[#171717]" : "bg-white ring-[#e0dbd3] hover:ring-[#171717]/40"
                  }`}
                >
                  {s.label}
                </button>
              ))}
            </div>
          </div>

          {/* client */}
          <div className="rounded-2xl border border-[#eee9e1] p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold">{appt.name ?? "Client"}</p>
                <p className="truncate text-xs text-[#7a756d]">{appt.email}</p>
                {appt.phone && <p className="text-xs text-[#7a756d]">{appt.phone}</p>}
              </div>
              <Link
                href={`/admin/users/fiche?email=${encodeURIComponent(appt.email)}`}
                style={{ color: "#171717" }}
                className="flex shrink-0 items-center gap-1.5 rounded-full bg-[#171717]/[0.06] px-3 py-1.5 text-xs"
              >
                <UserRound size={13} /> Fiche
              </Link>
            </div>
            {customer && (
              <p className="mt-2 text-xs text-[#7a756d]">
                {customer.visits} visite(s) avant celle-ci{customer.noShows ? ` · ${customer.noShows} absence(s)` : ""}
              </p>
            )}
            {customer?.notes && <p className="mt-2 whitespace-pre-line rounded-xl bg-[#faf8f5] p-2.5 text-xs">{customer.notes}</p>}
            {customer && customer.tryList.length > 0 && (
              <div className="mt-3">
                <p className="text-xs font-medium">À essayer</p>
                <div className="mt-1 flex flex-wrap gap-1.5">
                  {customer.tryList.map((p) => (
                    <span key={p.id} className="rounded-full bg-[#171717]/[0.06] px-2.5 py-1 text-xs">
                      {p.name}
                    </span>
                  ))}
                </div>
              </div>
            )}
            <div className="mt-3 flex flex-wrap gap-2">
              {appt.phone && (
                <AdminButton href={`tel:${appt.phone.replace(/\s/g, "")}`} icon={Phone}>
                  Appeler
                </AdminButton>
              )}
              <AdminButton href={`mailto:${appt.email}`} icon={Mail}>
                Écrire
              </AdminButton>
            </div>
          </div>

          {/* note de l'équipe */}
          <div>
            <p className="mb-2 text-xs font-medium text-[#3d3a35]">Note sur ce rendez-vous (visible seulement par l&apos;équipe)</p>
            <textarea className={`${inputClass} min-h-[84px]`} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Ex. aime les boisés, allergique au jasmin…" />
            {note !== (appt.staff_note ?? "") && (
              <div className="mt-2">
                <AdminButton variant="primary" disabled={busy} onClick={() => send({ staff_note: note }, "Note enregistrée")}>
                  Enregistrer la note
                </AdminButton>
              </div>
            )}
          </div>

          {/* déplacer */}
          {appt.status === "confirmed" && (
            <div>
              {!moving ? (
                <AdminButton icon={CalendarClock} onClick={() => setMoving(true)}>
                  Déplacer
                </AdminButton>
              ) : (
                <div className="space-y-3 rounded-2xl border border-[#eee9e1] p-4">
                  <div className="grid grid-cols-2 gap-2">
                    <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
                    <input type="time" step={300} className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} />
                  </div>
                  <div className="flex gap-2">
                    <AdminButton
                      variant="primary"
                      disabled={busy || !date || !time}
                      onClick={async () => {
                        const ok = await send({ date, time, notify: tell }, "Rendez-vous déplacé")
                        if (ok) setMoving(false)
                      }}
                    >
                      Confirmer
                    </AdminButton>
                    <AdminButton variant="ghost" onClick={() => setMoving(false)}>
                      Annuler
                    </AdminButton>
                  </div>
                </div>
              )}
            </div>
          )}

          <label className="flex items-center justify-between gap-3 border-t border-[#eee9e1] pt-4">
            <span className="text-sm">Prévenir le client par e-mail (annulation, déplacement)</span>
            <Toggle checked={tell} onChange={setTell} label="Prévenir le client" />
          </label>
        </div>
      )}
    </Modal>
  )
}
