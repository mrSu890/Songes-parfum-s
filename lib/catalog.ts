import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { localize } from "@/lib/translate"
import { CARD_SELECT, slugify, sortImages } from "@/lib/perfumes"
import { HOUSE_COLUMNS, belongsTo, type House as HouseRow } from "@/lib/houses"

/* ====================================================================
   CATALOGUE PUBLIC : tous les parfums visibles + les maisons (marques)
   Une « maison » = la marque écrite dans la fiche du parfum (champ Marque).
   ==================================================================== */

export async function getVisiblePerfumes(): Promise<any[]> {
  try {
    const { data, error } = await supabaseAdmin
      .from("products")
      .select(CARD_SELECT)
      .eq("is_hidden", false)
      .eq("is_archived", false)
      .order("display_order", { ascending: true, nullsFirst: false })
      .order("createdAt", { ascending: false })
    if (error || !data) return []
    return (await localize(
      data.map((p: any) => ({ ...sortImages(p), category: p?.categories?.name ?? null, main_image: p?.product_images?.[0]?.url ?? null }))
    )) as any[]
  } catch (err) {
    console.error("catalogue:", err)
    return []
  }
}

export type House = {
  name: string
  slug: string
  count: number
  image: string | null // photo d'un de ses parfums
  logo?: string | null
  country?: string | null
  founded?: string | null
}

export function housesOf(perfumes: any[]): House[] {
  const map = new Map<string, House>()
  for (const p of perfumes) {
    const name = String(p.brand ?? "").trim()
    if (!name) continue
    const slug = slugify(name)
    const h = map.get(slug) ?? { name, slug, count: 0, image: null }
    h.count++
    if (!h.image && p.main_image) h.image = p.main_image
    map.set(slug, h)
  }
  return [...map.values()].sort((a, b) => a.name.localeCompare(b.name, "fr"))
}

/** Les maisons visibles (table « houses »), avec leurs parfums visibles.
 *  Si la table n'existe pas encore : on déduit les maisons des parfums. */
export async function getHouses(perfumes: any[]): Promise<House[]> {
  const { data, error } = await supabaseAdmin
    .from("houses")
    .select(HOUSE_COLUMNS)
    .eq("is_hidden", false)
    .order("display_order")
    .order("name")
  if (error || !data) return housesOf(perfumes)
  return (data as HouseRow[]).map((h) => {
    const mine = perfumes.filter((p) => belongsTo(p.brand, h))
    return {
      name: h.name,
      slug: h.slug,
      count: mine.length,
      image: h.image_url ?? mine.find((p) => p.main_image)?.main_image ?? null,
      logo: h.logo_url,
      country: h.country,
      founded: h.founded,
    }
  })
}

/** Une maison (page /maisons/[slug]) */
export async function getHouse(slug: string): Promise<HouseRow | null> {
  const { data, error } = await supabaseAdmin.from("houses").select(HOUSE_COLUMNS).eq("slug", slug).eq("is_hidden", false).maybeSingle()
  if (error || !data) return null
  return localizeHouse(data as HouseRow)
}

// l'histoire est écrite en français dans l'admin ; traduite automatiquement pour NL / EN si DeepL est configuré
async function localizeHouse(h: HouseRow): Promise<HouseRow> {
  try {
    return (await localize(h)) as HouseRow
  } catch {
    return h
  }
}
