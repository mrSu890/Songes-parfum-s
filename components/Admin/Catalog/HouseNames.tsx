"use client"

import { useEffect, useState } from "react"
import { api } from "@/lib/adminApi"

/* Propose les maisons existantes quand on tape le champ « Maison / marque » */
export default function HouseNames() {
  const [names, setNames] = useState<string[]>([])
  useEffect(() => {
    api
      .get<{ houses: { name: string }[] }>("/api/admin/houses")
      .then((r) => setNames(r.houses.map((h) => h.name)))
      .catch(() => setNames([]))
  }, [])
  return (
    <datalist id="house-names">
      {names.map((n) => (
        <option key={n} value={n} />
      ))}
    </datalist>
  )
}
