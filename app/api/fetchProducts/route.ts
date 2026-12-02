import { localize } from "@/lib/translate"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { CARD_SELECT, sortImages } from "@/lib/perfumes"

/* Tous les parfums visibles (cartes), du plus récent au plus ancien. */
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("products")
    .select(CARD_SELECT)
    .eq("is_hidden", false)
    .eq("is_archived", false)
    .order("display_order", { ascending: true })
    .order("createdAt", { ascending: false })

  if (error) {
    console.error("fetchProducts:", error.message)
    return Response.json({ error: "Erreur lors de la récupération des parfums" }, { status: 500 })
  }

  const formatted = (data ?? []).map((p: any) => ({
    ...sortImages(p),
    category: p.categories?.name ?? null,
    thumbnail_url: p.product_images?.[0]?.url ?? null,
  }))
  return Response.json(await localize(formatted))
}
