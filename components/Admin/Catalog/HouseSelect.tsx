"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/adminApi"
import { inputClass } from "@/components/Admin/ui/controls"

/* Choix de la maison dans une liste (les maisons de l'admin), ou « Autre » pour taper */
export default function HouseSelect({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [names, setNames] = useState<string[] | null>(null)
  const [other, setOther] = useState(false)
  useEffect(() => {
    api
      .get<{ houses: { name: string }[] }>("/api/admin/houses")
      .then((r) => setNames(r.houses.map((h) => h.name)))
      .catch(() => setNames([]))
  }, [])

  const known = !!names?.some((n) => n === value)
  const showInput = other || (names !== null && !!value && !known)

  if (names !== null && names.length === 0)
    return <input className={inputClass} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Nom de la maison" />

  return (
    <div>
      <select
        className={inputClass}
        value={showInput ? "__other" : value}
        onChange={(e) => {
          if (e.target.value === "__other") {
            setOther(true)
            onChange("")
          } else {
            setOther(false)
            onChange(e.target.value)
          }
        }}
      >
        <option value="">Choisir une maison…</option>
        {(names ?? []).map((n) => (
          <option key={n} value={n}>
            {n}
          </option>
        ))}
        <option value="__other">Autre (taper le nom)</option>
      </select>
      {showInput && <input autoFocus className={`${inputClass} mt-2`} value={value} onChange={(e) => onChange(e.target.value)} placeholder="Nom de la maison" />}
    </div>
  )
}
