import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"

// Liste légère des parfums pour l'admin
export async function GET() {
  const { data, error } = await supabaseAdmin
    .from("products")
    .select("id, name, slug, price, show_price, coming_soon, brand, olfactive_family, category_id, createdAt, is_hidden, is_archived, display_order, product_images(url, display_order)")
    .order("display_order", { ascending: true })
    .order("createdAt", { ascending: false })

  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const products = (data ?? []).map((p: any) => {
    const imgs = [...(p.product_images ?? [])].sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
    return {
      id: p.id,
      name: p.name,
      slug: p.slug,
      price: p.price == null ? null : Number(p.price),
      show_price: !!p.show_price,
      coming_soon: !!p.coming_soon,
      brand: p.brand ?? "",
      olfactive_family: p.olfactive_family ?? "",
      category_id: p.category_id ?? null,
      createdAt: p.createdAt,
      is_hidden: !!p.is_hidden,
      is_archived: !!p.is_archived,
      thumbnail: imgs[0]?.url ?? null,
      photoCount: imgs.length,
    }
  })

  return NextResponse.json({ products })
}
