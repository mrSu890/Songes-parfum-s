import type { ProductType } from "@/types/product"

/* Les derniers produits vus, gardés dans le navigateur du visiteur (rien n'est envoyé au serveur). */

const KEY = "songes-recent-v1"
const MAX = 8

export function rememberProduct(p: ProductType) {
  if (!p?.slug) return
  try {
    const snap = {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price,
      show_price: p.show_price ?? false,
      coming_soon: p.coming_soon ?? false,
      evocation: p.evocation ?? null,
      brand: p.brand ?? null,
      olfactive_family: p.olfactive_family ?? null,
      product_images: (p.product_images ?? []).slice(0, 8).map((i) => ({ id: i.id, url: i.url, display_order: i.display_order ?? 0 })),
    }
    const list = readRecent().filter((x) => x.slug !== p.slug)
    list.unshift(snap as unknown as ProductType)
    localStorage.setItem(KEY, JSON.stringify(list.slice(0, MAX)))
  } catch {}
}

export function readRecent(excludeSlug?: string): ProductType[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const list = JSON.parse(raw) as ProductType[]
    return Array.isArray(list) ? list.filter((x) => x && x.slug && x.slug !== excludeSlug) : []
  } catch {
    return []
  }
}
