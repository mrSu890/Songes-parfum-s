/* ====================================================================
   PARFUM (table « products » dans Supabase)
   Pas de vente en ligne : un prix indicatif peut s'afficher (show_price).
   ==================================================================== */

export type ProductImage = {
  id: number;
  url: string;
  display_order?: number | null;
  // gardés pour compatibilité avec les composants hérités
  color?: string | null;
  lit_url?: string | null;
  is_hover?: boolean | null;
  worn_for?: string | null;
};

export type Category = {
  id: number;
  name: string;
  slug: string;
};

export type ProductType = {
  id: number;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;

  // maison / marque du parfum
  brand?: string | null;
  // ex. « Eau de parfum », « Extrait »
  concentration?: string | null;
  // contenance indicative, ex. « 50 ml »
  volume?: string | null;

  olfactive_family?: string | null;
  top_notes?: string[] | null;
  heart_notes?: string[] | null;
  base_notes?: string[] | null;
  // ambiance (une phrase, une image)
  mood?: string | null;
  // courte accroche sous le nom
  evocation?: string | null;

  // prix indicatif (en euros), affiché seulement si show_price
  price: number | null;
  show_price?: boolean | null;
  // « bientôt en boutique »
  coming_soon?: boolean | null;

  is_hidden?: boolean;
  category_id?: number | null;
  category?: string | null;
  categories?: Pick<Category, "id" | "name"> | null;

  product_images: ProductImage[];

  // parfums proposés en bas de la fiche (lus par l'API)
  product_suggestions?: ProductType[];

  // compatibilité : anciens champs, toujours vides
  variant_color?: string;
  product_type?: string | null;
  gender?: string | null;
};

/** Le prix indicatif à afficher, ou null */
export function displayPrice(p: Pick<ProductType, "price" | "show_price">, locale = "fr"): string | null {
  if (!p.show_price || p.price == null || !Number.isFinite(Number(p.price))) return null;
  const n = Number(p.price);
  return new Intl.NumberFormat(locale === "en" ? "en-BE" : `${locale}-BE`, {
    style: "currency",
    currency: "EUR",
    maximumFractionDigits: n % 1 === 0 ? 0 : 2,
  }).format(n);
}
