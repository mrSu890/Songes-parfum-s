"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import { useParams, useRouter } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, ExternalLink, ImagePlus, Plus, Search, Trash2, X } from "lucide-react"
import { AdminButton, EmptyState, PageHeader, Panel, Skeleton } from "@/components/Admin/ui/kit"
import { Field, Modal, Toggle, inputClass } from "@/components/Admin/ui/controls"
import { api, errorMessage, notify } from "@/lib/adminApi"
import type { House } from "@/lib/houses"

type P = { id: number; name: string; slug: string; brand: string; is_hidden: boolean; is_archived: boolean; coming_soon: boolean; thumbnail: string | null }

const EMPTY = { name: "", country: "", city: "", founded: "", founders: "", website: "", description: "", logo_url: "", image_url: "", is_hidden: false }

/* ====================================================================
   ADMIN → UNE MAISON : histoire, logo, infos, et ses parfums
   (ajouter un parfum existant, en créer un nouveau, en retirer un)
   ==================================================================== */
export default function AdminHouse() {
  const { id } = useParams<{ id: string }>()
  const router = useRouter()
  const [form, setForm] = useState(EMPTY)
  const [slug, setSlug] = useState("")
  const [products, setProducts] = useState<P[]>([])
  const [others, setOthers] = useState<P[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [uploading, setUploading] = useState<"logo_url" | "image_url" | null>(null)
  const [adding, setAdding] = useState(false)
  const [picked, setPicked] = useState<number[]>([])
  const [q, setQ] = useState("")
  const logoInput = useRef<HTMLInputElement | null>(null)
  const imageInput = useRef<HTMLInputElement | null>(null)

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ house: House; products: P[]; others: P[] }>(`/api/admin/houses/${id}`)
      const h = res.house
      setForm({
        name: h.name ?? "",
        country: h.country ?? "",
        city: h.city ?? "",
        founded: h.founded ?? "",
        founders: h.founders ?? "",
        website: h.website ?? "",
        description: h.description ?? "",
        logo_url: h.logo_url ?? "",
        image_url: h.image_url ?? "",
        is_hidden: !!h.is_hidden,
      })
      setSlug(h.slug)
      setProducts(res.products)
      setOthers(res.others)
      setDirty(false)
    } catch (e) {
      notify.error(errorMessage(e, "Maison introuvable"))
      router.push("/admin/houses")
    } finally {
      setLoading(false)
    }
  }, [id, router])
  useEffect(() => {
    load()
  }, [load])

  const set = <K extends keyof typeof EMPTY>(k: K, v: (typeof EMPTY)[K]) => {
    setForm((f) => ({ ...f, [k]: v }))
    setDirty(true)
  }

  async function save() {
    setSaving(true)
    try {
      await api.put(`/api/admin/houses/${id}`, form)
      notify.success("Maison enregistrée")
      await load()
    } catch (e) {
      notify.error(errorMessage(e, "Enregistrement impossible"))
    } finally {
      setSaving(false)
    }
  }

  async function upload(kind: "logo_url" | "image_url", file: File | undefined) {
    if (!file) return
    setUploading(kind)
    try {
      const fd = new FormData()
      fd.append("file", file)
      fd.append("houseId", String(id))
      const res = await api.upload<{ url: string }>("/api/admin/houses/upload", fd)
      const next = { ...form, [kind]: res.url }
      setForm(next)
      await api.put(`/api/admin/houses/${id}`, next)
      notify.success(kind === "logo_url" ? "Logo ajouté" : "Image ajoutée")
    } catch (e) {
      notify.error(errorMessage(e, "Envoi impossible"))
    } finally {
      setUploading(null)
    }
  }

  async function remove() {
    if (!confirm(`Supprimer la maison « ${form.name} » ? Ses parfums ne sont pas supprimés : ils restent dans le catalogue, sans maison.`)) return
    try {
      await api.del(`/api/admin/houses/${id}`)
      notify.success("Maison supprimée")
      router.push("/admin/houses")
    } catch (e) {
      notify.error(errorMessage(e, "Suppression impossible"))
    }
  }

  async function detach(p: P) {
    if (!confirm(`Retirer « ${p.name} » de ${form.name} ? Le parfum n'est pas supprimé.`)) return
    try {
      await api.del(`/api/admin/houses/${id}/products`, { productId: p.id })
      notify.success("Parfum retiré de la maison")
      await load()
    } catch (e) {
      notify.error(errorMessage(e, "Impossible de retirer le parfum"))
    }
  }

  async function attach() {
    if (!picked.length) return
    try {
      await api.post(`/api/admin/houses/${id}/products`, { ids: picked })
      notify.success(picked.length > 1 ? `${picked.length} parfums ajoutés` : "Parfum ajouté")
      setAdding(false)
      setPicked([])
      await load()
    } catch (e) {
      notify.error(errorMessage(e, "Ajout impossible"))
    }
  }

  async function createPerfume() {
    const name = prompt(`Nom du nouveau parfum de ${form.name} :`)?.trim()
    if (!name) return
    try {
      const res = await api.post<{ id: number }>("/api/admin/products/create", { name, brand: form.name })
      notify.success("Parfum créé : complète sa fiche")
      router.push(`/admin/catalog/${res.id}`)
    } catch (e) {
      notify.error(errorMessage(e, "Création impossible"))
    }
  }

  const otherList = useMemo(() => {
    const s = q.trim().toLowerCase()
    // d'abord les parfums sans maison
    return [...others]
      .filter((p) => !s || `${p.name} ${p.brand}`.toLowerCase().includes(s))
      .sort((a, b) => Number(!!a.brand) - Number(!!b.brand) || a.name.localeCompare(b.name))
  }, [others, q])

  if (loading)
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-48" />
        <Skeleton className="h-64" />
      </div>
    )

  return (
    <>
      <div className="mb-4 flex items-center justify-between">
        <AdminButton href="/admin/houses" variant="ghost" icon={ArrowLeft}>
          Toutes les maisons
        </AdminButton>
        <Link href={`/maisons/${slug}`} target="_blank" className="inline-flex items-center gap-1.5 text-xs text-[#7a756d]">
          Voir sur le site <ExternalLink size={13} />
        </Link>
      </div>

      <PageHeader
        title={form.name || "Maison"}
        actions={
          <AdminButton variant="primary" onClick={save} disabled={saving || !dirty}>
            {saving ? "Enregistrement…" : dirty ? "Enregistrer" : "Enregistré"}
          </AdminButton>
        }
      />

      <div className="space-y-4">
        <Panel title="Logo et image">
          <div className="flex flex-wrap gap-4">
            {(
              [
                ["logo_url", "Logo", logoInput, "PNG transparent ou SVG de préférence"],
                ["image_url", "Image d'ambiance", imageInput, "Affichée en grand sur la page de la maison"],
              ] as const
            ).map(([kind, label, ref, hint]) => (
              <div key={kind} className="w-40">
                <button
                  type="button"
                  onClick={() => ref.current?.click()}
                  className="flex aspect-square w-full cursor-pointer items-center justify-center overflow-hidden rounded-3xl border border-dashed border-[#d9d3c9] bg-[#faf8f5] text-[#9a948a]"
                >
                  {form[kind] ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={form[kind]} alt="" className={`h-full w-full ${kind === "logo_url" ? "object-contain p-4" : "object-cover"}`} />
                  ) : uploading === kind ? (
                    <span className="text-xs">Envoi…</span>
                  ) : (
                    <ImagePlus size={22} />
                  )}
                </button>
                <input ref={ref} type="file" accept="image/*" className="hidden" onChange={(e) => upload(kind, e.target.files?.[0])} />
                <p className="mt-2 text-xs font-medium">{label}</p>
                <p className="text-[11px] text-[#9a948a]">{hint}</p>
                {form[kind] && (
                  <button type="button" onClick={() => set(kind, "")} className="mt-1 cursor-pointer text-[11px] text-[#9b1c1c]">
                    Retirer
                  </button>
                )}
              </div>
            ))}
          </div>
        </Panel>

        <Panel title="Histoire et infos">
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="sm:col-span-2">
              <Field label="Nom" hint="Si tu changes le nom, ses parfums suivent automatiquement.">
                <input className={inputClass} value={form.name} onChange={(e) => set("name", e.target.value)} />
              </Field>
            </div>
            <div className="sm:col-span-2">
              <Field label="Histoire" hint="Quelques phrases, affichées sur la page de la maison.">
                <textarea className={`${inputClass} min-h-40`} value={form.description} onChange={(e) => set("description", e.target.value)} />
              </Field>
            </div>
            <Field label="Pays">
              <input className={inputClass} value={form.country} onChange={(e) => set("country", e.target.value)} />
            </Field>
            <Field label="Ville">
              <input className={inputClass} value={form.city} onChange={(e) => set("city", e.target.value)} />
            </Field>
            <Field label="Année de création">
              <input className={inputClass} value={form.founded} onChange={(e) => set("founded", e.target.value)} />
            </Field>
            <Field label="Fondateur·rice·s / parfumeur·se">
              <input className={inputClass} value={form.founders} onChange={(e) => set("founders", e.target.value)} />
            </Field>
            <div className="sm:col-span-2">
              <Field label="Site officiel" hint="Facultatif">
                <input className={inputClass} value={form.website} onChange={(e) => set("website", e.target.value)} placeholder="https://" />
              </Field>
            </div>
            <div className="flex items-center justify-between gap-4 sm:col-span-2">
              <div>
                <p className="text-sm font-medium">Visible sur le site</p>
                <p className="text-xs text-[#9a948a]">Masquée = invisible dans « Nos maisons ».</p>
              </div>
              <Toggle checked={!form.is_hidden} onChange={(v) => set("is_hidden", !v)} label="Visible" />
            </div>
          </div>
        </Panel>

        <Panel
          title={`Parfums (${products.length})`}
          action={
            <div className="flex gap-2">
              <AdminButton icon={Plus} onClick={() => setAdding(true)}>
                Ajouter
              </AdminButton>
              <AdminButton variant="primary" icon={Plus} onClick={createPerfume}>
                Nouveau
              </AdminButton>
            </div>
          }
          padded={false}
        >
          {products.length === 0 ? (
            <div className="p-5">
              <EmptyState title="Aucun parfum dans cette maison" description="« Ajouter » pour ranger un parfum existant, « Nouveau » pour en créer un." />
            </div>
          ) : (
            <ul className="divide-y divide-[#efebe5]">
              {products.map((p) => (
                <li key={p.id} className="flex items-center gap-3 px-5 py-3">
                  <Link href={`/admin/catalog/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                    <span className="h-12 w-12 shrink-0 overflow-hidden rounded-2xl bg-[#f3efe8]">
                      {p.thumbnail && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.thumbnail} alt="" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm font-medium">{p.name}</span>
                      <span className="block text-xs text-[#9a948a]">
                        {p.is_archived ? "Archivé" : p.is_hidden ? "Masqué sur le site" : p.coming_soon ? "Bientôt en boutique" : "Visible"}
                      </span>
                    </span>
                  </Link>
                  <button type="button" onClick={() => detach(p)} aria-label="Retirer de la maison" className="flex h-9 w-9 cursor-pointer items-center justify-center rounded-full text-[#9a948a] hover:bg-[#171717]/[0.06]">
                    <X size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </Panel>

        <div className="pt-2">
          <AdminButton variant="danger" icon={Trash2} onClick={remove}>
            Supprimer la maison
          </AdminButton>
        </div>
      </div>

      <Modal
        open={adding}
        title={`Ajouter à ${form.name}`}
        onClose={() => {
          setAdding(false)
          setPicked([])
        }}
        footer={
          <AdminButton variant="primary" onClick={attach} disabled={!picked.length}>
            {picked.length ? `Ajouter (${picked.length})` : "Choisis des parfums"}
          </AdminButton>
        }
      >
        <div className="mb-3 flex items-center gap-2 rounded-2xl border border-[#e0dbd3] px-3">
          <Search size={15} className="text-[#9a948a]" />
          <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Chercher un parfum" className="h-10 flex-1 bg-transparent text-sm outline-none" />
        </div>
        {otherList.length === 0 ? (
          <p className="py-6 text-center text-sm text-[#9a948a]">Aucun autre parfum dans le catalogue.</p>
        ) : (
          <ul className="space-y-1">
            {otherList.map((p) => {
              const on = picked.includes(p.id)
              return (
                <li key={p.id}>
                  <button
                    type="button"
                    onClick={() => setPicked((l) => (on ? l.filter((x) => x !== p.id) : [...l, p.id]))}
                    className={`flex w-full cursor-pointer items-center gap-3 rounded-2xl px-3 py-2 text-left ${on ? "bg-[#171717] text-white" : "hover:bg-[#faf8f5]"}`}
                  >
                    <span className="h-10 w-10 shrink-0 overflow-hidden rounded-xl bg-[#f3efe8]">
                      {p.thumbnail && (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={p.thumbnail} alt="" className="h-full w-full object-cover" />
                      )}
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate text-sm">{p.name}</span>
                      <span className={`block truncate text-xs ${on ? "text-white/70" : "text-[#9a948a]"}`}>{p.brand ? `Actuellement : ${p.brand}` : "Sans maison"}</span>
                    </span>
                  </button>
                </li>
              )
            })}
          </ul>
        )}
      </Modal>
    </>
  )
}
