import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { familyName } from "@/lib/olfactive"
import { cookies } from "next/headers"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

/* ====================================================================
   RECHERCHE (public)
   GET /api/search?q=rose  ->  parfums, pages et collections qui correspondent
   Sans texte : quelques suggestions (nouveautés, pages, collections)
   Les noms propres (produits, pages, albums) ne sont jamais traduits.
   ==================================================================== */

export async function GET(req: Request) {
  const raw = new URL(req.url).searchParams.get("q") ?? ""
  // on retire les caractères qui ont un sens dans les filtres Supabase
  const q = raw.replace(/[,()%*"'\\:]/g, " ").replace(/\s+/g, " ").trim().slice(0, 60)
  const has = q.length > 0
  const like = `%${q}%`
  const locale = (await cookies()).get("NEXT_LOCALE")?.value ?? "fr"

  try {
    // ----- produits -----
    let productsQuery = supabaseAdmin
      .from("products")
      .select(
        "id, name, slug, olfactive_family, brand, product_images(url, display_order)"
      )
      .eq("is_hidden", false)
      .eq("is_archived", false)
      .limit(has ? 6 : 4)

    productsQuery = has
      ? productsQuery.or(`name.ilike.${like},brand.ilike.${like},description.ilike.${like},evocation.ilike.${like},mood.ilike.${like}`)
      : productsQuery.order("createdAt", { ascending: false })

    // ----- pages -----
    let pagesQuery = supabaseAdmin
      .from("pages")
      .select("title, slug")
      .eq("visible", true)
      .order("created_at", { ascending: true })
      .limit(8)
    if (has) pagesQuery = pagesQuery.ilike("title", like)

    // ----- collections -----
    let collectionsQuery = supabaseAdmin
      .from("collectionPages")
      .select("title, slug")
      .order("created_at", { ascending: false })
      .limit(6)
    if (has) collectionsQuery = collectionsQuery.ilike("title", like)

    const [products, pages, collections] = await Promise.all([productsQuery, pagesQuery, collectionsQuery])

    return NextResponse.json({
      products: (products.data ?? []).map((p: any) => ({
        id: p.id,
        name: p.name,
        slug: p.slug,
        family: familyName(p.olfactive_family, locale) ?? p.brand ?? null,
        image: [...(p.product_images ?? [])].sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))[0]?.url ?? null,
      })),
      pages: pages.data ?? [],
      collections: collections.data ?? [],
    })
  } catch (err) {
    console.error("search:", err)
    return NextResponse.json({ products: [], pages: [], collections: [] })
  }
}
