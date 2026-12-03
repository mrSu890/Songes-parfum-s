import { slugify } from "@/lib/perfumes"

/* ====================================================================
   MAISONS (marques de la boutique)
   Une maison = une ligne de la table « houses » (logo, histoire, infos).
   Un parfum appartient à une maison par son champ « Maison / marque » :
   on compare les noms simplifiés (accents, majuscules, apostrophes ignorés).
   ==================================================================== */

export type House = {
  id: string
  name: string
  slug: string
  country: string | null
  city: string | null
  founded: string | null
  founders: string | null
  website: string | null
  description: string | null
  logo_url: string | null
  image_url: string | null
  is_hidden: boolean
  display_order: number
}

export const HOUSE_COLUMNS =
  "id, name, slug, country, city, founded, founders, website, description, logo_url, image_url, is_hidden, display_order"

/** clé de comparaison d'un nom de maison */
export const houseKey = (name: string | null | undefined) => slugify(String(name ?? "").trim())

/** ce parfum appartient-il à cette maison ? (« Dissident » compte pour « Dissident Parfums ») */
export function belongsTo(brand: string | null | undefined, house: Pick<House, "name" | "slug">) {
  const b = houseKey(brand)
  if (!b) return false
  const keys = [house.slug, houseKey(house.name)]
  return keys.some((k) => k === b || k === `${b}-parfums` || k === `${b}-perfumes` || `${k}-parfums` === b)
}
