"use client"

import { useEffect, useState } from "react"
import { Field, Modal, Toggle, inputClass } from "@/components/Admin/ui/controls"
import { AdminButton } from "@/components/Admin/ui/kit"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { brusselsDate } from "./shared"

/* Ajouter un rendez-vous à la main (pris par téléphone, en boutique…) */

type Service = { id: string; name: string; duration_min: number; is_active: boolean }
type Perfume = { id: number; name: string }

export default function NewApptSheet({ open, defaultDate, onClose, onCreated }: { open: boolean; defaultDate?: string; onClose: () => void; onCreated: () => void }) {
  const [services, setServices] = useState<Service[]>([])
  const [perfumes, setPerfumes] = useState<Perfume[]>([])
  const [serviceId, setServiceId] = useState("")
  const [date, setDate] = useState(defaultDate ?? brusselsDate(Date.now()))
  const [time, setTime] = useState("10:00")
  const [first, setFirst] = useState("")
  const [last, setLast] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [productId, setProductId] = useState("")
  const [message, setMessage] = useState("")
  const [tell, setTell] = useState(true)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) return
    if (defaultDate) setDate(defaultDate)
    api.get<{ services: Service[] }>("/api/admin/appointments/settings").then((r) => {
      const act = r.services.filter((s) => s.is_active)
      setServices(act)
      setServiceId((v) => v || act[0]?.id || "")
    })
    api.get<{ products: Perfume[] }>("/api/admin/products").then((r) => setPerfumes(r.products)).catch(() => {})
  }, [open, defaultDate])

  async function save() {
    setBusy(true)
    try {
      await api.post("/api/admin/appointments", { serviceId, date, time, firstName: first, lastName: last, email, phone, productId: productId || null, message, notify: tell })
      notify.success("Rendez-vous ajouté")
      setFirst("")
      setLast("")
      setEmail("")
      setPhone("")
      setMessage("")
      setProductId("")
      onCreated()
      onClose()
    } catch (e) {
      notify.error(errorMessage(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <Modal
      open={open}
      title="Nouveau rendez-vous"
      onClose={onClose}
      footer={
        <AdminButton variant="primary" onClick={save} disabled={busy || !serviceId || !email}>
          {busy ? "Enregistrement…" : "Ajouter"}
        </AdminButton>
      }
    >
      <div className="grid gap-4">
        <Field label="Prestation">
          <select className={inputClass} value={serviceId} onChange={(e) => setServiceId(e.target.value)}>
            {services.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.duration_min} min)
              </option>
            ))}
          </select>
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Date">
            <input type="date" className={inputClass} value={date} onChange={(e) => setDate(e.target.value)} />
          </Field>
          <Field label="Heure">
            <input type="time" step={300} className={inputClass} value={time} onChange={(e) => setTime(e.target.value)} />
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="Prénom">
            <input className={inputClass} value={first} onChange={(e) => setFirst(e.target.value)} />
          </Field>
          <Field label="Nom">
            <input className={inputClass} value={last} onChange={(e) => setLast(e.target.value)} />
          </Field>
        </div>
        <Field label="E-mail">
          <input type="email" inputMode="email" className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} />
        </Field>
        <Field label="Téléphone">
          <input type="tel" inputMode="tel" className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} />
        </Field>
        <Field label="Parfum (facultatif)">
          <select className={inputClass} value={productId} onChange={(e) => setProductId(e.target.value)}>
            <option value="">—</option>
            {perfumes.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Message (facultatif)">
          <textarea className={`${inputClass} min-h-[72px]`} value={message} onChange={(e) => setMessage(e.target.value)} />
        </Field>
        <label className="flex items-center justify-between gap-3">
          <span className="text-sm">Envoyer la confirmation par e-mail</span>
          <Toggle checked={tell} onChange={setTell} label="Envoyer la confirmation" />
        </label>
      </div>
    </Modal>
  )
}
