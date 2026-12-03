"use client"

import { useState } from "react"
import { inputClass } from "./controls"

/* ====================================================================
   CHOIX RAPIDE : des pastilles pour les valeurs courantes, + « Autre »
   pour taper une valeur à la main. Un 2e toucher sur la pastille choisie l'enlève.
   ==================================================================== */
export default function ChipChoice({
  value,
  onChange,
  options,
  otherLabel = "Autre",
  placeholder,
}: {
  value: string
  onChange: (v: string) => void
  options: { value: string; label?: string }[]
  otherLabel?: string | false
  placeholder?: string
}) {
  const known = options.some((o) => o.value === value)
  const [other, setOther] = useState(!!value && !known)
  const chip = (on: boolean) =>
    `cursor-pointer rounded-full px-3.5 py-2 text-sm transition ${on ? "bg-[#171717] text-white" : "bg-[#171717]/[0.06] text-[#3d3a35] hover:bg-[#171717]/[0.1]"}`
  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            className={chip(!other && value === o.value)}
            onClick={() => {
              setOther(false)
              onChange(value === o.value ? "" : o.value)
            }}
          >
            {o.label ?? o.value}
          </button>
        ))}
        {otherLabel !== false && (
          <button
            type="button"
            className={chip(other)}
            onClick={() => {
              setOther(true)
              if (known) onChange("")
            }}
          >
            {otherLabel}
          </button>
        )}
      </div>
      {other && (
        <input autoFocus className={`${inputClass} mt-2`} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} />
      )}
    </div>
  )
}

export const CONCENTRATIONS = [
  { value: "Eau de parfum" },
  { value: "Extrait de parfum", label: "Extrait" },
  { value: "Eau de toilette" },
  { value: "Parfum" },
  { value: "Huile parfumée", label: "Huile" },
]

export const VOLUMES = [{ value: "30 ml" }, { value: "50 ml" }, { value: "100 ml" }]
