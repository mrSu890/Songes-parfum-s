"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowLeft } from "lucide-react"
import { AdminButton, PageHeader, Panel } from "@/components/Admin/ui/kit"
import { Field, inputClass } from "@/components/Admin/ui/controls"
import HouseSelect from "@/components/Admin/Catalog/HouseSelect"
import ChipChoice, { CONCENTRATIONS, VOLUMES } from "@/components/Admin/ui/ChipChoice"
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
  const [concentration, setConcentration] = useState("Eau de parfum")
  const [volume, setVolume] = useState("100 ml")

  // arrivée depuis une maison : /admin/catalog/new?maison=Ella%20K
  useEffect(() => {
    const m = new URLSearchParams(window.location.search).get("maison")
    if (m) setBrand(m)
  }, [])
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
        concentration,
        volume,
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
            <div className="sm:col-span-2">
              <Field label="Maison">
                <HouseSelect value={brand} onChange={setBrand} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-xs font-medium text-[#3d3a35]">Concentration</p>
              <ChipChoice value={concentration} onChange={setConcentration} options={CONCENTRATIONS} />
            </div>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-xs font-medium text-[#3d3a35]">Contenance</p>
              <ChipChoice value={volume} onChange={setVolume} options={VOLUMES} placeholder="Ex. 75 ml" />
            </div>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-xs font-medium text-[#3d3a35]">Famille olfactive</p>
              <ChipChoice value={family} onChange={setFamily} options={FAMILY_ADMIN_LIST.map((f) => ({ value: f.id, label: f.label }))} otherLabel={false} />
            </div>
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
