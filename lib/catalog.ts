import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { localize } from "@/lib/translate"
import { CARD_SELECT, slugify, sortImages } from "@/lib/perfumes"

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

export type House = { name: string; slug: string; count: number; image: string | null }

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
