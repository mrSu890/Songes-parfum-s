import { localize } from "@/lib/translate"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { CARD_SELECT, FULL_SELECT, sortImages } from "@/lib/perfumes"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

/* Fiche d'un parfum + parfums proposés en dessous (même famille d'abord, puis les plus récents). */
export async function GET(_req: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  if (!slug) return NextResponse.json({ error: "Invalid slug" }, { status: 400 })

  const { data, error } = await supabaseAdmin
    .from("products")
    .select(FULL_SELECT)
    .eq("slug", slug)
    .eq("is_hidden", false)
    .eq("is_archived", false)
    .single()

  if (error || !data) return NextResponse.json({ error: "Product not found" }, { status: 404 })
  const product = sortImages(data as any)

  // Suggestions : choisies à la main (suggestion_ids) sinon la même famille olfactive
  const picked: number[] = Array.isArray(product.suggestion_ids)
    ? product.suggestion_ids.map((x: unknown) => Number(x)).filter((n: number) => Number.isFinite(n) && n !== product.id)
    : []
  let suggestions: any[] = []
  if (picked.length) {
    const { data: rows } = await supabaseAdmin.from("products").select(CARD_SELECT).in("id", picked).eq("is_hidden", false).eq("is_archived", false)
    const byId = new Map((rows ?? []).map((r: any) => [Number(r.id), r]))
    suggestions = picked.map((id) => byId.get(id)).filter(Boolean)
  } else {
    let q = supabaseAdmin.from("products").select(CARD_SELECT).eq("is_hidden", false).eq("is_archived", false).neq("id", product.id).order("createdAt", { ascending: false }).limit(8)
    if (product.olfactive_family) q = q.eq("olfactive_family", product.olfactive_family)
    const { data: rows } = await q
    suggestions = rows ?? []
    if (suggestions.length < 4) {
      const { data: more } = await supabaseAdmin
        .from("products")
        .select(CARD_SELECT)
        .eq("is_hidden", false)
        .eq("is_archived", false)
        .neq("id", product.id)
        .order("createdAt", { ascending: false })
        .limit(8)
      const seen = new Set(suggestions.map((s: any) => s.id))
      suggestions = [...suggestions, ...(more ?? []).filter((m: any) => !seen.has(m.id))].slice(0, 8)
    }
  }

  return NextResponse.json(
    await localize({
      ...product,
      category: product.categories?.name ?? null,
      product_suggestions: suggestions.map(sortImages),
    }),
    { status: 200 }
  )
}
