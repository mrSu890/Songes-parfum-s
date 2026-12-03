"use client"

import { useCallback, useEffect, useMemo, useState } from "react"
import Link from "next/link"
import { Plus, Search } from "lucide-react"
import { AdminButton, EmptyState, PageHeader, Panel, Skeleton } from "@/components/Admin/ui/kit"
import { Field, Modal, inputClass } from "@/components/Admin/ui/controls"
import { api, errorMessage, notify } from "@/lib/adminApi"

type Row = { id: string; name: string; slug: string; country: string | null; founded: string | null; logo_url: string | null; is_hidden: boolean; count: number }

/* ====================================================================
   ADMIN → MAISONS : toutes les maisons de la boutique
   Toucher une maison pour modifier son histoire, son logo et ses parfums.
   ==================================================================== */
export default function AdminHouses() {
  const [rows, setRows] = useState<Row[]>([])
  const [orphans, setOrphans] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [query, setQuery] = useState("")
  const [creating, setCreating] = useState(false)
  const [name, setName] = useState("")
  const [saving, setSaving] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await api.get<{ houses: Row[]; orphans: number }>("/api/admin/houses")
      setRows(res.houses)
      setOrphans(res.orphans)
      setError(null)
    } catch (e) {
      setError(errorMessage(e, "Impossible de charger les maisons"))
    } finally {
      setLoading(false)
    }
  }, [])
  useEffect(() => {
    load()
  }, [load])

  const list = useMemo(() => {
    const q = query.trim().toLowerCase()
    return q ? rows.filter((r) => `${r.name} ${r.country ?? ""}`.toLowerCase().includes(q)) : rows
  }, [rows, query])

  async function create() {
    if (!name.trim()) return notify.error("Le nom est obligatoire")
    setSaving(true)
    try {
      const res = await api.post<{ id: string }>("/api/admin/houses", { name: name.trim() })
      notify.success("Maison créée")
      window.location.href = `/admin/houses/${res.id}`
    } catch (e) {
      notify.error(errorMessage(e, "Création impossible"))
      setSaving(false)
    }
  }

  return (
    <>
      <PageHeader
        title="Maisons"
        description="Les marques de la boutique. Chaque parfum appartient à une maison (champ « Maison / marque » de sa fiche)."
        actions={
          <AdminButton variant="primary" icon={Plus} onClick={() => setCreating(true)}>
            Nouvelle maison
          </AdminButton>
        }
      />

      {error ? (
        <Panel>
          <p className="text-sm text-[#9b1c1c]">{error}</p>
        </Panel>
      ) : (
        <Panel padded={false}>
          <div className="flex items-center gap-2 border-b border-[#efebe5] px-5 py-3">
            <Search size={16} className="text-[#9a948a]" />
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Chercher une maison" className="h-9 flex-1 bg-transparent text-sm outline-none" />
            {!loading && <span className="text-xs text-[#9a948a]">{rows.length} maisons</span>}
          </div>
          {loading ? (
            <div className="space-y-2 p-5">
              {Array.from({ length: 6 }).map((_, i) => (
                <Skeleton key={i} className="h-14" />
              ))}
            </div>
          ) : list.length === 0 ? (
            <div className="p-5">
              <EmptyState title="Aucune maison" description="Crée la première maison avec le bouton en haut." />
            </div>
          ) : (
            <ul className="divide-y divide-[#efebe5]">
              {list.map((h) => (
                <li key={h.id}>
                  <Link href={`/admin/houses/${h.id}`} className="flex items-center gap-4 px-5 py-3 transition hover:bg-[#faf8f5]">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-2xl bg-[#f3efe8] text-sm font-semibold text-[#7a756d]">
                      {h.logo_url ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={h.logo_url} alt="" className="h-full w-full object-contain p-1.5" />
                      ) : (
                        h.name.replace(/^d['’]/i, "").slice(0, 1).toUpperCase()
                      )}
                    </span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{h.name}</span>
                      <span className="block truncate text-xs text-[#9a948a]">
                        {[h.country, h.founded].filter(Boolean).join(" · ") || "Infos à compléter"}
                        {!h.logo_url && " · sans logo"}
                      </span>
                    </span>
                    <span className="shrink-0 text-right text-xs text-[#7a756d]">
                      {h.count} parfum{h.count > 1 ? "s" : ""}
                      {h.is_hidden && <span className="block text-[#b86e00]">Masquée</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      )}

      {orphans > 0 && !loading && (
        <p className="mt-4 text-xs text-[#7a756d]">
          {orphans} parfum{orphans > 1 ? "s n'ont" : " n'a"} pas encore de maison. Ouvre une maison puis « Ajouter des parfums » pour les ranger.
        </p>
      )}

      <Modal
        open={creating}
        title="Nouvelle maison"
        onClose={() => setCreating(false)}
        footer={
          <AdminButton variant="primary" onClick={create} disabled={saving}>
            {saving ? "Création…" : "Créer"}
          </AdminButton>
        }
      >
        <Field label="Nom de la maison" hint="Tu complèteras l'histoire, le logo et les parfums juste après.">
          <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} autoFocus onKeyDown={(e) => e.key === "Enter" && create()} />
        </Field>
      </Modal>
    </>
  )
}
