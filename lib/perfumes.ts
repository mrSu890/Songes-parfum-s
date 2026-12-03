import { repairImageUrl } from "@/lib/supabaseUrl"
/* ====================================================================
   PARFUMS : colonnes lues dans Supabase (un seul endroit à modifier)
   ==================================================================== */

// Pour une carte (rangées, grilles, recherche)
export const CARD_SELECT =
  "id, name, slug, price, show_price, coming_soon, brand, olfactive_family, evocation, category_id, createdAt, categories (id, name), product_images (id, url, display_order)"

// Pour la fiche complète
export const FULL_SELECT =
  "*, categories (id, name), product_images (id, url, display_order)"

type WithImages = { product_images?: { display_order?: number | null }[] | null }

/** Trie les photos de chaque parfum dans l'ordre choisi dans l'admin */
export function sortImages<T extends WithImages>(p: T): T {
  return {
    ...p,
    product_images: [...(p.product_images ?? [])]
      .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
      .map((i: any) => (i?.url ? { ...i, url: repairImageUrl(i.url) } : i)),
  }
}

/** Nettoie une liste de notes tapée dans l'admin (« bergamote, poivre rose ») */
export function parseNotes(v: unknown): string[] {
  const list = Array.isArray(v) ? v : typeof v === "string" ? v.split(/[,\n;]/) : []
  return list.map((x) => String(x).trim()).filter(Boolean).slice(0, 30)
}

/** Adresse lisible à partir d'un nom (« Fleur d'été » → « fleur-dete ») */
export const slugify = (text: string) =>
  text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .replace(/[^\w-]+/g, "")
    .replace(/--+/g, "-")
    .replace(/^-+|-+$/g, "")
