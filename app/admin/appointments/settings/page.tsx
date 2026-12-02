"use client"

import { useEffect, useState } from "react"
import { ArrowDown, ArrowUp, CalendarDays, Plus, Save, Trash2, X } from "lucide-react"
import { AdminButton, PageHeader, Panel, Skeleton } from "@/components/Admin/ui/kit"
import { Field, Toggle, inputClass } from "@/components/Admin/ui/controls"
import { api, errorMessage, notify } from "@/lib/adminApi"

/* ====================================================================
   CRÉNEAUX & HORAIRES
   - prestations : nom, durée, places par créneau, active ou non
   - horaires : pour chaque jour, une ou plusieurs plages (ex. 10:00–13:00 et 14:00–18:00)
   - dates bloquées : vacances, fermetures (journée entière ou quelques heures)
   - réglages : pas des créneaux, délai minimum, réservation jusqu'à…
   ==================================================================== */

type Service = { id?: string; name: string; description: string | null; duration_min: number; capacity: number; is_active: boolean }
type Hour = { weekday: number; start_time: string; end_time: string; service_id: string | null }
type Block = { id: string; start_date: string; end_date: string; start_time: string | null; end_time: string | null; reason: string | null }
type Settings = { step_min: number; min_notice_hours: number; max_days_ahead: number; exclusive: boolean }

// lundi d'abord (0 = dimanche dans la base)
const WEEK: [number, string][] = [
  [1, "Lundi"],
  [2, "Mardi"],
  [3, "Mercredi"],
  [4, "Jeudi"],
  [5, "Vendredi"],
  [6, "Samedi"],
  [0, "Dimanche"],
]

const fmtDate = (d: string) => new Date(`${d}T12:00:00Z`).toLocaleDateString("fr-BE", { timeZone: "UTC", weekday: "short", day: "numeric", month: "long", year: "numeric" })

export default function BookingSettingsPage() {
  const [services, setServices] = useState<Service[] | null>(null)
  const [hours, setHours] = useState<Hour[]>([])
  const [blocks, setBlocks] = useState<Block[]>([])
  const [settings, setSettings] = useState<Settings | null>(null)
  const [busy, setBusy] = useState<string>("")
  const [dirty, setDirty] = useState({ services: false, hours: false, settings: false })
  const [nb, setNb] = useState({ start_date: "", end_date: "", partial: false, start_time: "12:00", end_time: "14:00", reason: "" })

  useEffect(() => {
    api
      .get<{ services: Service[]; hours: Hour[]; blocks: Block[]; settings: Settings }>("/api/admin/appointments/settings")
      .then((r) => {
        setServices(r.services)
        setHours(r.hours.map((h) => ({ ...h, start_time: h.start_time.slice(0, 5), end_time: h.end_time.slice(0, 5) })))
        setBlocks(r.blocks)
        setSettings(r.settings)
      })
      .catch((e) => notify.error(errorMessage(e)))
  }, [])

  async function save(part: "services" | "hours" | "settings") {
    setBusy(part)
    try {
      await api.put("/api/admin/appointments/settings", { [part]: part === "services" ? services : part === "hours" ? hours : settings })
      setDirty((d) => ({ ...d, [part]: false }))
      notify.success("Enregistré")
      if (part === "services") {
        const r = await api.get<{ services: Service[] }>("/api/admin/appointments/settings")
        setServices(r.services)
      }
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy("")
    }
  }

  const editService = (i: number, patch: Partial<Service>) => {
    setServices((list) => (list ?? []).map((s, k) => (k === i ? { ...s, ...patch } : s)))
    setDirty((d) => ({ ...d, services: true }))
  }
  const moveService = (i: number, dir: -1 | 1) => {
    setServices((list) => {
      const l = [...(list ?? [])]
      const j = i + dir
      if (j < 0 || j >= l.length) return l
      ;[l[i], l[j]] = [l[j], l[i]]
      return l
    })
    setDirty((d) => ({ ...d, services: true }))
  }

  const setHour = (idx: number, patch: Partial<Hour>) => {
    setHours((list) => list.map((h, k) => (k === idx ? { ...h, ...patch } : h)))
    setDirty((d) => ({ ...d, hours: true }))
  }
  const addHour = (weekday: number) => {
    const last = hours.filter((h) => h.weekday === weekday).sort((a, b) => a.end_time.localeCompare(b.end_time)).pop()
    setHours((list) => [...list, { weekday, start_time: last ? "14:00" : "10:00", end_time: last ? "18:00" : "18:00", service_id: null }])
    setDirty((d) => ({ ...d, hours: true }))
  }
  const removeHour = (idx: number) => {
    setHours((list) => list.filter((_, k) => k !== idx))
    setDirty((d) => ({ ...d, hours: true }))
  }

  async function addBlock() {
    if (!nb.start_date) return notify.error("Choisis au moins une date")
    setBusy("block")
    try {
      const r = await api.post<{ block: Block }>("/api/admin/appointments/settings", {
        start_date: nb.start_date,
        end_date: nb.end_date || nb.start_date,
        start_time: nb.partial ? nb.start_time : null,
        end_time: nb.partial ? nb.end_time : null,
        reason: nb.reason,
      })
      setBlocks((l) => [...l, r.block].sort((a, b) => a.start_date.localeCompare(b.start_date)))
      setNb({ start_date: "", end_date: "", partial: false, start_time: "12:00", end_time: "14:00", reason: "" })
      notify.success("Dates bloquées")
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy("")
    }
  }

  async function removeBlock(id: string) {
    try {
      await api.del("/api/admin/appointments/settings", { id })
      setBlocks((l) => l.filter((b) => b.id !== id))
      notify.success("Dates débloquées")
    } catch (e) {
      notify.error(errorMessage(e))
    }
  }

  if (!services || !settings) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  const SaveBtn = ({ part }: { part: "services" | "hours" | "settings" }) =>
    dirty[part] ? (
      <AdminButton variant="primary" icon={Save} onClick={() => save(part)} disabled={busy === part}>
        {busy === part ? "…" : "Enregistrer"}
      </AdminButton>
    ) : null

  return (
    <>
      <PageHeader
        title="Créneaux & horaires"
        description="Ce que les clients peuvent réserver sur le site, et quand."
        actions={
          <AdminButton href="/admin/agenda" icon={CalendarDays}>
            Agenda
          </AdminButton>
        }
      />

      <div className="space-y-4 pb-20">
        {/* PRESTATIONS */}
        <Panel title="Prestations" description="Durée d'un rendez-vous et nombre de personnes accueillies en même temps." action={<SaveBtn part="services" />}>
          <div className="space-y-3">
            {services.map((s, i) => (
              <div key={s.id ?? `new-${i}`} className={`rounded-2xl border p-4 ${s.is_active ? "border-[#e9e5df]" : "border-dashed border-[#e0dbd3] opacity-60"}`}>
                <div className="grid gap-3 sm:grid-cols-[1fr_110px_110px]">
                  <Field label="Nom">
                    <input className={inputClass} value={s.name} onChange={(e) => editService(i, { name: e.target.value })} placeholder="Ex. Conseil personnalisé" />
                  </Field>
                  <Field label="Durée (min)">
                    <input className={inputClass} inputMode="numeric" value={s.duration_min} onChange={(e) => editService(i, { duration_min: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                  </Field>
                  <Field label="Places">
                    <input className={inputClass} inputMode="numeric" value={s.capacity} onChange={(e) => editService(i, { capacity: Number(e.target.value.replace(/\D/g, "")) || 0 })} />
                  </Field>
                  <div className="sm:col-span-3">
                    <Field label="Description (visible par les clients)">
                      <input className={inputClass} value={s.description ?? ""} onChange={(e) => editService(i, { description: e.target.value })} />
                    </Field>
                  </div>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2">
                  <label className="flex items-center gap-2 text-sm">
                    <Toggle checked={s.is_active} onChange={(v) => editService(i, { is_active: v })} label="Réservable" />
                    Réservable sur le site
                  </label>
                  <div className="flex gap-1">
                    <IconBtn label="Monter" onClick={() => moveService(i, -1)} disabled={i === 0}>
                      <ArrowUp size={14} />
                    </IconBtn>
                    <IconBtn label="Descendre" onClick={() => moveService(i, 1)} disabled={i === services.length - 1}>
                      <ArrowDown size={14} />
                    </IconBtn>
                    <IconBtn
                      label="Supprimer"
                      onClick={() => {
                        if (!window.confirm(`Retirer « ${s.name || "cette prestation"} » ? (Si elle a déjà des rendez-vous, elle sera seulement désactivée.)`)) return
                        setServices((l) => (l ?? []).filter((_, k) => k !== i))
                        setDirty((d) => ({ ...d, services: true }))
                      }}
                    >
                      <Trash2 size={14} />
                    </IconBtn>
                  </div>
                </div>
              </div>
            ))}
            <AdminButton
              icon={Plus}
              onClick={() => {
                setServices((l) => [...(l ?? []), { name: "", description: null, duration_min: 45, capacity: 1, is_active: true }])
                setDirty((d) => ({ ...d, services: true }))
              }}
            >
              Ajouter une prestation
            </AdminButton>
          </div>
        </Panel>

        {/* HORAIRES */}
        <Panel title="Horaires des rendez-vous" description="Pour chaque jour, les plages où l'on peut réserver. Aucune plage = jour fermé." action={<SaveBtn part="hours" />}>
          <div className="divide-y divide-[#f0ece5]">
            {WEEK.map(([wd, label]) => {
              const items = hours.map((h, idx) => ({ h, idx })).filter((x) => x.h.weekday === wd)
              return (
                <div key={wd} className="flex flex-col gap-2 py-3 sm:flex-row sm:items-start">
                  <p className={`w-28 shrink-0 pt-2 text-sm font-medium ${items.length ? "" : "text-[#9a948a]"}`}>{label}</p>
                  <div className="flex flex-1 flex-col gap-2">
                    {items.length === 0 && <p className="pt-2 text-sm text-[#9a948a]">Fermé</p>}
                    {items.map(({ h, idx }) => (
                      <div key={idx} className="flex items-center gap-2">
                        <input type="time" step={900} className={`${inputClass} !w-auto`} value={h.start_time} onChange={(e) => setHour(idx, { start_time: e.target.value })} />
                        <span className="text-sm text-[#9a948a]">–</span>
                        <input type="time" step={900} className={`${inputClass} !w-auto`} value={h.end_time} onChange={(e) => setHour(idx, { end_time: e.target.value })} />
                        {h.service_id && <span className="text-xs text-[#9a948a]">{services.find((s) => s.id === h.service_id)?.name ?? "1 prestation"}</span>}
                        <IconBtn label="Retirer la plage" onClick={() => removeHour(idx)}>
                          <X size={14} />
                        </IconBtn>
                      </div>
                    ))}
                    <button type="button" onClick={() => addHour(wd)} className="w-fit cursor-pointer text-xs text-[#3d3a35] underline underline-offset-4">
                      + ajouter une plage
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        </Panel>

        {/* DATES BLOQUÉES */}
        <Panel title="Dates bloquées" description="Vacances, fermeture, événement : plus aucun créneau proposé ces jours-là.">
          <div className="space-y-2">
            {blocks.length === 0 && <p className="text-sm text-[#9a948a]">Aucune date bloquée à venir.</p>}
            {blocks.map((b) => (
              <div key={b.id} className="flex items-center gap-3 rounded-2xl bg-[#faf8f5] px-3 py-2.5">
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium capitalize">
                    {fmtDate(b.start_date)}
                    {b.end_date !== b.start_date && ` → ${fmtDate(b.end_date)}`}
                  </p>
                  <p className="text-xs text-[#7a756d]">
                    {b.start_time && b.end_time ? `de ${b.start_time.slice(0, 5)} à ${b.end_time.slice(0, 5)}` : "toute la journée"}
                    {b.reason ? ` · ${b.reason}` : ""}
                  </p>
                </div>
                <IconBtn label="Débloquer" onClick={() => removeBlock(b.id)}>
                  <Trash2 size={14} />
                </IconBtn>
              </div>
            ))}
          </div>
          <div className="mt-5 grid gap-3 rounded-2xl border border-[#e9e5df] p-4 sm:grid-cols-2">
            <Field label="Du">
              <input type="date" className={inputClass} value={nb.start_date} onChange={(e) => setNb((n) => ({ ...n, start_date: e.target.value }))} />
            </Field>
            <Field label="Au (facultatif)">
              <input type="date" className={inputClass} value={nb.end_date} onChange={(e) => setNb((n) => ({ ...n, end_date: e.target.value }))} />
            </Field>
            <label className="flex items-center gap-2 text-sm sm:col-span-2">
              <Toggle checked={nb.partial} onChange={(v) => setNb((n) => ({ ...n, partial: v }))} label="Seulement quelques heures" />
              Seulement quelques heures
            </label>
            {nb.partial && (
              <>
                <Field label="De">
                  <input type="time" step={900} className={inputClass} value={nb.start_time} onChange={(e) => setNb((n) => ({ ...n, start_time: e.target.value }))} />
                </Field>
                <Field label="À">
                  <input type="time" step={900} className={inputClass} value={nb.end_time} onChange={(e) => setNb((n) => ({ ...n, end_time: e.target.value }))} />
                </Field>
              </>
            )}
            <div className="sm:col-span-2">
              <Field label="Raison (pour toi)">
                <input className={inputClass} value={nb.reason} onChange={(e) => setNb((n) => ({ ...n, reason: e.target.value }))} placeholder="Ex. Vacances" />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <AdminButton variant="primary" icon={Plus} onClick={addBlock} disabled={busy === "block"}>
                Bloquer
              </AdminButton>
            </div>
          </div>
          <p className="mt-3 text-xs text-[#9a948a]">Les rendez-vous déjà pris ces jours-là ne sont pas annulés : regarde l&apos;agenda.</p>
        </Panel>

        {/* RÉGLAGES */}
        <Panel title="Réglages" action={<SaveBtn part="settings" />}>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Un créneau toutes les" hint="Ex. 30 min : 10:00, 10:30, 11:00…">
              <select
                className={inputClass}
                value={settings.step_min}
                onChange={(e) => {
                  setSettings({ ...settings, step_min: Number(e.target.value) })
                  setDirty((d) => ({ ...d, settings: true }))
                }}
              >
                {[15, 20, 30, 45, 60, 90, 120].map((n) => (
                  <option key={n} value={n}>
                    {n} min
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Réserver au moins … heures avant" hint="Évite les réservations de dernière minute">
              <input
                className={inputClass}
                inputMode="numeric"
                value={settings.min_notice_hours}
                onChange={(e) => {
                  setSettings({ ...settings, min_notice_hours: Number(e.target.value.replace(/\D/g, "")) || 0 })
                  setDirty((d) => ({ ...d, settings: true }))
                }}
              />
            </Field>
            <Field label="Réservation possible jusqu'à … jours">
              <input
                className={inputClass}
                inputMode="numeric"
                value={settings.max_days_ahead}
                onChange={(e) => {
                  setSettings({ ...settings, max_days_ahead: Number(e.target.value.replace(/\D/g, "")) || 1 })
                  setDirty((d) => ({ ...d, settings: true }))
                }}
              />
            </Field>
          </div>
          <label className="mt-5 flex items-start gap-3">
            <Toggle
              checked={settings.exclusive}
              onChange={(v) => {
                setSettings({ ...settings, exclusive: v })
                setDirty((d) => ({ ...d, settings: true }))
              }}
              label="Une seule prestation à la fois"
            />
            <span className="text-sm">
              Une seule prestation à la fois
              <span className="block text-xs text-[#9a948a]">Activé : pendant un rendez-vous, les autres prestations ne sont plus proposées (une seule personne pour recevoir).</span>
            </span>
          </label>
        </Panel>
      </div>
    </>
  )
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-full bg-[#171717]/[0.06] disabled:opacity-30"
    >
      {children}
    </button>
  )
}
