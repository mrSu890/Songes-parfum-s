"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useRouter } from "next/navigation"
import { ArrowDown, ArrowLeft, ArrowUp, Copy, ExternalLink, ImagePlus, Save, Trash2, X } from "lucide-react"
import { AdminButton, PageHeader, Panel, Skeleton } from "@/components/Admin/ui/kit"
import { Field, Toggle, inputClass } from "@/components/Admin/ui/controls"
import HouseSelect from "@/components/Admin/Catalog/HouseSelect"
import ChipChoice, { CONCENTRATIONS, VOLUMES } from "@/components/Admin/ui/ChipChoice"
import { api, errorMessage, notify } from "@/lib/adminApi"
import { resizeImage } from "@/lib/imageTools"
import { FAMILY_ADMIN_LIST } from "@/lib/olfactive"

/* ====================================================================
   FICHE PARFUM (admin)
   Textes, famille, notes de tête / cœur / fond, ambiance, photos,
   prix indicatif (affiché ou masqué), « bientôt en boutique », suggestions.
   ==================================================================== */

type Category = { id: number; name: string }
type Lite = { id: number; name: string }

type Form = {
  name: string
  slug: string
  brand: string
  concentration: string
  volume: string
  evocation: string
  description: string
  mood: string
  olfactive_family: string
  top_notes: string
  heart_notes: string
  base_notes: string
  price: string
  show_price: boolean
  coming_soon: boolean
  is_hidden: boolean
  category_id: string
  display_order: string
}

const EMPTY: Form = {
  name: "",
  slug: "",
  brand: "",
  concentration: "",
  volume: "",
  evocation: "",
  description: "",
  mood: "",
  olfactive_family: "",
  top_notes: "",
  heart_notes: "",
  base_notes: "",
  price: "",
  show_price: false,
  coming_soon: false,
  is_hidden: true,
  category_id: "",
  display_order: "0",
}

const join = (v: unknown) => (Array.isArray(v) ? v.join(", ") : "")

export default function ProductEditor({ id }: { id: string }) {
  const router = useRouter()
  const [form, setForm] = useState<Form>(EMPTY)
  const [images, setImages] = useState<string[]>([])
  const [suggestions, setSuggestions] = useState<number[]>([])
  const [all, setAll] = useState<Lite[]>([])
  const [categories, setCategories] = useState<Category[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [uploading, setUploading] = useState(0)
  const [dirty, setDirty] = useState(false)
  const fileRef = useRef<HTMLInputElement | null>(null)

  const load = useCallback(async () => {
    try {
      const [p, cats, list] = await Promise.all([
        api.get<any>(`/api/admin/products/${id}`),
        api.get<Category[]>("/api/admin/categories").catch(() => []),
        api.get<{ products: Lite[] }>("/api/admin/products").catch(() => ({ products: [] })),
      ])
      setForm({
        name: p.name ?? "",
        slug: p.slug ?? "",
        brand: p.brand ?? "",
        concentration: p.concentration ?? "",
        volume: p.volume ?? "",
        evocation: p.evocation ?? "",
        description: p.description ?? "",
        mood: p.mood ?? "",
        olfactive_family: p.olfactive_family ?? "",
        top_notes: join(p.top_notes),
        heart_notes: join(p.heart_notes),
        base_notes: join(p.base_notes),
        price: p.price == null ? "" : String(p.price),
        show_price: !!p.show_price,
        coming_soon: !!p.coming_soon,
        is_hidden: !!p.is_hidden,
        category_id: p.category_id == null ? "" : String(p.category_id),
        display_order: String(p.display_order ?? 0),
      })
      setImages((p.product_images ?? []).map((i: any) => i.url))
      setSuggestions(Array.isArray(p.suggestion_ids) ? p.suggestion_ids.map(Number) : [])
      setCategories(cats)
      setAll(list.products.filter((x) => String(x.id) !== String(id)))
      setDirty(false)
    } catch (e) {
      notify.error(errorMessage(e, "Impossible de charger le parfum"))
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => {
    load()
  }, [load])

  // prévenir avant de quitter avec des changements non enregistrés
  useEffect(() => {
    if (!dirty) return
    const onBefore = (e: BeforeUnloadEvent) => {
      e.preventDefault()
    }
    window.addEventListener("beforeunload", onBefore)
    return () => window.removeEventListener("beforeunload", onBefore)
  }, [dirty])

  const set = <K extends keyof Form>(k: K, v: Form[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setDirty(true)
  }

  async function save() {
    if (!form.name.trim()) return notify.error("Le nom est obligatoire")
    setSaving(true)
    try {
      const r = await api.post<{ slug: string }>("/api/admin/products/update", {
        id: Number(id),
        ...form,
        images,
        suggestion_ids: suggestions,
      })
      setForm((f) => ({ ...f, slug: r.slug }))
      setDirty(false)
      notify.success("Parfum enregistré")
    } catch (e) {
      notify.error(errorMessage(e, "Erreur lors de l'enregistrement"))
    } finally {
      setSaving(false)
    }
  }

  async function onFiles(files: FileList | null) {
    if (!files || files.length === 0) return
    const list = Array.from(files)
    setUploading((n) => n + list.length)
    for (const original of list) {
      try {
        const file = await resizeImage(original)
        const fd = new FormData()
        fd.append("file", file)
        fd.append("productId", id)
        const r = await api.upload<{ url: string }>("/api/admin/products/upload-product-image", fd)
        setImages((imgs) => [...imgs, r.url])
        setDirty(true)
      } catch (e) {
        notify.error(errorMessage(e, `Envoi impossible : ${original.name}`))
      } finally {
        setUploading((n) => n - 1)
      }
    }
    if (fileRef.current) fileRef.current.value = ""
  }

  const move = (i: number, dir: -1 | 1) => {
    setImages((imgs) => {
      const j = i + dir
      if (j < 0 || j >= imgs.length) return imgs
      const next = [...imgs]
      ;[next[i], next[j]] = [next[j], next[i]]
      return next
    })
    setDirty(true)
  }

  async function duplicate() {
    if (dirty && !confirm("Des changements ne sont pas enregistrés. Dupliquer quand même la dernière version enregistrée ?")) return
    try {
      const r = await api.post<{ id: number }>(`/api/admin/products/${id}/duplicate`, { photos: false })
      notify.success("Copie créée : change le nom, les notes et ajoute ses photos")
      router.push(`/admin/catalog/${r.id}`)
    } catch (e) {
      notify.error(errorMessage(e, "Duplication impossible"))
    }
  }

  async function remove() {
    if (!confirm(`Supprimer « ${form.name} » ? Cette action est définitive.`)) return
    try {
      await api.post("/api/admin/products/delete", { id: Number(id) })
      notify.success("Parfum supprimé")
      router.push("/admin/catalog")
    } catch (e) {
      notify.error(errorMessage(e, "Suppression impossible"))
    }
  }

  const byId = useMemo(() => new Map(all.map((p) => [p.id, p.name])), [all])
  const area = `${inputClass} min-h-[96px] resize-y`

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-1/2" />
        <Skeleton className="h-64" />
        <Skeleton className="h-64" />
      </div>
    )
  }

  return (
    <>
      <div className="mb-4 flex items-center justify-between gap-2">
        <AdminButton href="/admin/catalog" variant="ghost" icon={ArrowLeft}>
          Parfums
        </AdminButton>
        {form.slug && (
          <AdminButton href={`/product/${form.slug}`} variant="ghost" icon={ExternalLink}>
            Voir sur le site
          </AdminButton>
        )}
      </div>

      <PageHeader
        title={form.name || "Parfum"}
        description="Remplis ce qui est utile : les champs vides n'apparaissent pas sur le site."
        actions={
          <>
            <AdminButton icon={Copy} onClick={duplicate}>
              Dupliquer
            </AdminButton>
            <AdminButton variant="primary" icon={Save} onClick={save} disabled={saving}>
              {saving ? "Enregistrement…" : dirty ? "Enregistrer" : "Enregistré"}
            </AdminButton>
          </>
        }
      />

      <div className="space-y-4 pb-28">
        <Panel title="Sur le site">
          <div className="space-y-4">
            <Row label="Visible sur le site" hint="Éteint = le parfum est masqué (brouillon).">
              <Toggle checked={!form.is_hidden} onChange={(v) => set("is_hidden", !v)} label="Visible" />
            </Row>
            <Row label="Bientôt en boutique" hint="Affiche « Bientôt en boutique » et cache le bouton de rendez-vous sur la fiche.">
              <Toggle checked={form.coming_soon} onChange={(v) => set("coming_soon", v)} label="Bientôt en boutique" />
            </Row>
          </div>
        </Panel>

        <Panel title="Identité">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Nom">
                <input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Maison">
                <HouseSelect value={form.brand} onChange={(v) => set("brand", v)} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-xs font-medium text-[#3d3a35]">Concentration</p>
              <ChipChoice value={form.concentration} onChange={(v) => set("concentration", v)} options={CONCENTRATIONS} placeholder="Ex. Eau de cologne" />
            </div>
            <div className="sm:col-span-2">
              <p className="mb-1.5 text-xs font-medium text-[#3d3a35]">Contenance</p>
              <ChipChoice value={form.volume} onChange={(v) => set("volume", v)} options={VOLUMES} placeholder="Ex. 75 ml" />
            </div>
            <Field label="Catégorie">
              <select className={inputClass} value={form.category_id} onChange={(e) => set("category_id", e.target.value)}>
                <option value="">Sans catégorie</option>
                {categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>
            </Field>
            <div className="sm:col-span-2">
              <Field label="Accroche" hint="Une courte phrase sous le nom">
                <input className={inputClass} value={form.evocation} onChange={(e) => set("evocation", e.target.value)} />
              </Field>
            </div>
          </div>
        </Panel>

        <Panel title="Odeur">
          <div className="grid gap-4">
            <div>
              <p className="mb-1.5 text-xs font-medium text-[#3d3a35]">Famille olfactive</p>
              <ChipChoice value={form.olfactive_family} onChange={(v) => set("olfactive_family", v)} options={FAMILY_ADMIN_LIST.map((f) => ({ value: f.id, label: f.label }))} otherLabel={false} />
            </div>
            <Field label="Notes de tête" hint="Séparées par des virgules : bergamote, poivre rose">
              <input className={inputClass} value={form.top_notes} onChange={(e) => set("top_notes", e.target.value)} />
            </Field>
            <Field label="Notes de cœur">
              <input className={inputClass} value={form.heart_notes} onChange={(e) => set("heart_notes", e.target.value)} />
            </Field>
            <Field label="Notes de fond">
              <input className={inputClass} value={form.base_notes} onChange={(e) => set("base_notes", e.target.value)} />
            </Field>
            <Field label="Ambiance" hint="Une image, un moment, une saison…">
              <textarea className={area} value={form.mood} onChange={(e) => set("mood", e.target.value)} />
            </Field>
            <Field label="Description">
              <textarea className={`${area} min-h-[140px]`} value={form.description} onChange={(e) => set("description", e.target.value)} />
            </Field>
          </div>
        </Panel>

        <Panel title="Photos" description="La première photo sert de couverture. Les flèches changent l'ordre.">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {images.map((url, i) => (
              <div key={url + i} className="group relative overflow-hidden rounded-2xl bg-[#f3f0ea]">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt="" className="aspect-[3/4] w-full object-cover" />
                {i === 0 && <span className="absolute left-2 top-2 rounded-full bg-white/90 px-2 py-0.5 text-[10px] font-medium">Couverture</span>}
                <div className="absolute inset-x-2 bottom-2 flex justify-between gap-1">
                  <div className="flex gap-1">
                    <IconBtn label="Avancer" onClick={() => move(i, -1)} disabled={i === 0}>
                      <ArrowUp size={14} />
                    </IconBtn>
                    <IconBtn label="Reculer" onClick={() => move(i, 1)} disabled={i === images.length - 1}>
                      <ArrowDown size={14} />
                    </IconBtn>
                  </div>
                  <IconBtn
                    label="Retirer"
                    onClick={() => {
                      setImages((imgs) => imgs.filter((_, k) => k !== i))
                      setDirty(true)
                    }}
                  >
                    <Trash2 size={14} />
                  </IconBtn>
                </div>
              </div>
            ))}
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="flex aspect-[3/4] cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-[#d9d3c9] text-sm text-[#7a756d] hover:bg-[#faf8f5]"
            >
              <ImagePlus size={22} strokeWidth={1.5} />
              {uploading > 0 ? `Envoi… (${uploading})` : "Ajouter"}
            </button>
          </div>
          <input ref={fileRef} type="file" accept="image/*" multiple hidden onChange={(e) => onFiles(e.target.files)} />
        </Panel>

        <Panel title="Prix indicatif" description="Pas de vente en ligne : ce prix est seulement informatif.">
          <div className="space-y-4">
            <Field label="Prix (€)">
              <input className={inputClass} inputMode="decimal" value={form.price} onChange={(e) => set("price", e.target.value)} placeholder="Ex. 145" />
            </Field>
            <Row label="Afficher le prix sur le site">
              <Toggle checked={form.show_price} onChange={(v) => set("show_price", v)} label="Afficher le prix" />
            </Row>
          </div>
        </Panel>

        <Panel title="Vous aimerez aussi" description="Vide = parfums de la même famille, choisis automatiquement.">
          <div className="flex flex-wrap gap-2">
            {suggestions.map((sid) => (
              <span key={sid} className="inline-flex items-center gap-1.5 rounded-full bg-[#171717]/[0.06] px-3 py-1.5 text-sm">
                {byId.get(sid) ?? `#${sid}`}
                <button
                  type="button"
                  aria-label="Retirer"
                  className="cursor-pointer opacity-60"
                  onClick={() => {
                    setSuggestions((s) => s.filter((x) => x !== sid))
                    setDirty(true)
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
              const v = Number(e.target.value)
              if (v && !suggestions.includes(v)) {
                setSuggestions((s) => [...s, v])
                setDirty(true)
              }
            }}
          >
            <option value="">+ Ajouter un parfum</option>
            {all
              .filter((p) => !suggestions.includes(p.id))
              .map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
          </select>
        </Panel>

        <Panel title="Avancé">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Adresse (slug)" hint="Laisse vide pour la générer depuis le nom">
              <input className={inputClass} value={form.slug} onChange={(e) => set("slug", e.target.value)} />
            </Field>
            <Field label="Ordre d'affichage" hint="Plus petit = plus haut dans les listes">
              <input className={inputClass} inputMode="numeric" value={form.display_order} onChange={(e) => set("display_order", e.target.value)} />
            </Field>
          </div>
          <div className="mt-6">
            <AdminButton variant="danger" icon={Trash2} onClick={remove}>
              Supprimer ce parfum
            </AdminButton>
          </div>
        </Panel>
      </div>

      {/* barre d'enregistrement collée en bas (téléphone) */}
      {dirty && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t border-[#e9e5df] bg-white/90 p-3 backdrop-blur lg:left-64" style={{ paddingBottom: "calc(12px + env(safe-area-inset-bottom))" }}>
          <div className="mx-auto flex max-w-3xl items-center justify-between gap-3">
            <span className="text-sm text-[#7a756d]">Modifications non enregistrées</span>
            <AdminButton variant="primary" icon={Save} onClick={save} disabled={saving || uploading > 0}>
              {saving ? "Enregistrement…" : "Enregistrer"}
            </AdminButton>
          </div>
        </div>
      )}
    </>
  )
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="flex items-center justify-between gap-4">
      <div className="min-w-0">
        <p className="text-sm font-medium">{label}</p>
        {hint && <p className="text-xs text-[#9a948a]">{hint}</p>}
      </div>
      {children}
    </div>
  )
}

function IconBtn({ label, onClick, disabled, children }: { label: string; onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      disabled={disabled}
      className="flex h-7 w-7 cursor-pointer items-center justify-center rounded-full bg-white/90 text-[#171717] shadow-sm disabled:opacity-30"
    >
      {children}
    </button>
  )
}
