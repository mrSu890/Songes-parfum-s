"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { AdminButton, PageHeader, Panel } from "@/components/Admin/ui/kit"
import { Field, inputClass } from "@/components/Admin/ui/controls"
import HouseNames from "@/components/Admin/Catalog/HouseNames"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { FAMILY_ADMIN_LIST } from "@/lib/olfactive"

type Category = { id: number; name: string }

// Création rapide : nom, maison, famille ; le reste se complète dans la fiche
export default function NewPerfumePage() {
  const router = useRouter()
  const [categories, setCategories] = useState<Category[]>([])
  const [name, setName] = useState("")
  const [brand, setBrand] = useState("")
  const [family, setFamily] = useState("")
  const [categoryId, setCategoryId] = useState("")
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.get<Category[]>("/api/admin/categories").then(setCategories).catch(() => setCategories([]))
  }, [])

  async function create() {
    if (!name.trim()) return notify.error("Le nom est obligatoire")
    setSaving(true)
    try {
      const res = await api.post<{ id: number }>("/api/admin/products/create", {
        name: name.trim(),
        brand: brand.trim(),
        olfactive_family: family || null,
        category_id: categoryId === "" ? null : Number(categoryId),
      })
      notify.success("Parfum créé : complète maintenant la fiche")
      router.push(`/admin/catalog/${res.id}`)
    } catch (e) {
      notify.error(errorMessage(e, "Erreur lors de la création"))
      setSaving(false)
    }
  }

  return (
    <>
      <div className="mb-4">
        <AdminButton href="/admin/catalog" variant="ghost" icon={ArrowLeft}>
          Retour aux parfums
        </AdminButton>
      </div>

      <PageHeader title="Nouveau parfum" description="Le parfum reste masqué sur le site tant que tu ne l'affiches pas dans sa fiche." />

      <div className="space-y-4">
        <Panel title="Informations de base">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Nom du parfum">
                <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus />
              </Field>
            </div>
            <Field label="Maison / marque" hint="Facultatif">
              <input list="house-names" className={inputClass} value={brand} onChange={(e) => setBrand(e.target.value)} />
                <HouseNames />
            </Field>
            <Field label="Famille olfactive">
              <select className={inputClass} value={family} onChange={(e) => setFamily(e.target.value)}>
                <option value="">—</option>
                {FAMILY_ADMIN_LIST.map((f) => (
                  <option key={f.id} value={f.id}>
                    {f.label}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Catégorie">
              <select className={inputClass} value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
                <option value="">Sans catégorie</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
          </div>
        </Panel>

        <div className="flex justify-end">
          <AdminButton variant="primary" onClick={create} disabled={saving}>
            {saving ? "Création…" : "Créer et compléter la fiche"}
          </AdminButton>
        </div>
      </div>
    </>
  )
}
