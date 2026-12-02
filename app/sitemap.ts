import type { MetadataRoute } from "next"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { SITE } from "@/lib/seo"

// Plan du site pour Google : pages fixes + parfums, pages et collections publiés (mis à jour au plus une fois par heure).
export const revalidate = 3600

type Row = { slug: string | null; visible?: boolean | null }

async function slugs(table: string, columns: string): Promise<string[]> {
  try {
    let query = supabaseAdmin.from(table).select(columns)
    if (table === "products") query = query.eq("is_hidden", false).eq("is_archived", false)
    const { data, error } = await query
    if (error || !data) return []
    return (data as unknown as Row[]).filter((r) => r.slug && r.visible !== false).map((r) => r.slug as string)
  } catch {
    return []
  }
}

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const now = new Date()
  const fixed = ["", "/rendez-vous", "/conseil", "/about", "/privacy", "/legal/faq", "/legal/contact"]
  const [products, rootPages, collections] = await Promise.all([
    slugs("products", "slug"),
    slugs("pages", "slug, visible"),
    slugs("collectionPages", "slug, visible"),
  ])
  const urls = [
    ...fixed.map((p) => ({ url: `${SITE}${p}`, changeFrequency: "weekly" as const, priority: p === "" ? 1 : 0.7 })),
    ...rootPages.map((s) => ({ url: `${SITE}/${s}`, changeFrequency: "weekly" as const, priority: 0.8 })),
    ...collections.map((s) => ({ url: `${SITE}/collections/${s}`, changeFrequency: "weekly" as const, priority: 0.7 })),
    ...products.map((s) => ({ url: `${SITE}/product/${s}`, changeFrequency: "weekly" as const, priority: 0.8 })),
  ]
  return urls.map((u) => ({ ...u, lastModified: now }))
}
