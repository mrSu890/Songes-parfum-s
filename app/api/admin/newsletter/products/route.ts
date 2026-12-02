import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { SITE_URL } from "@/lib/emailBlocks"
import { familyName } from "@/lib/olfactive"

export const runtime = "nodejs"

/* ADMIN : liste des parfums (nom, famille, photo, lien) pour les grilles de la newsletter. ?q= filtre par nom */
export async function GET(req: Request) {
  const q = (new URL(req.url).searchParams.get("q") || "").trim().toLowerCase()
  const { data, error } = await supabaseAdmin
    .from("products")
    .select("id, name, price, show_price, slug, brand, olfactive_family, product_images (url, display_order)")
    .eq("is_hidden", false)
    .eq("is_archived", false)
    .order("createdAt", { ascending: false })
    .limit(300)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const items = (data ?? [])
    .filter((p: any) => !q || String(p.name).toLowerCase().includes(q))
    .slice(0, 60)
    .map((p: any) => {
      const img = [...(p.product_images ?? [])].sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))[0]
      const sub = [p.brand, familyName(p.olfactive_family, "fr")].filter(Boolean).join(" · ") || null
      return { id: p.id, name: p.name, price: p.show_price && p.price != null ? Number(p.price) : null, sub, imageUrl: img?.url ?? "", url: `${SITE_URL}/product/${p.slug}` }
    })
  return NextResponse.json({ items })
}
