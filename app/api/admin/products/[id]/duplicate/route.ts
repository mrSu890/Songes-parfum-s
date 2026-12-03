import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"

// Duplique un parfum (copie masquée, avec ses photos)
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const opts = await req.json().catch(() => ({}))
  const withPhotos = opts?.photos !== false
  const { data: src, error } = await supabaseAdmin.from("products").select("*, product_images (url, display_order)").eq("id", id).single()
  if (error || !src) return NextResponse.json({ error: "Parfum introuvable" }, { status: 404 })

  const { id: _old, createdAt: _c, product_images, slug, name, ...rest } = src as any
  if (!withPhotos) rest.suggestion_ids = []
  let newSlug = `${slug}-copie`
  for (let i = 2; i < 50; i++) {
    const { data } = await supabaseAdmin.from("products").select("id").eq("slug", newSlug).maybeSingle()
    if (!data) break
    newSlug = `${slug}-copie-${i}`
  }

  const { data: created, error: insErr } = await supabaseAdmin
    .from("products")
    .insert({ ...rest, name: `${name} (copie)`, slug: newSlug, is_hidden: true, is_archived: false })
    .select("id")
    .single()
  if (insErr || !created) return NextResponse.json({ error: insErr?.message ?? "Copie impossible" }, { status: 500 })

  const imgs = (product_images ?? []) as { url: string; display_order: number | null }[]
  if (withPhotos && imgs.length) {
    await supabaseAdmin.from("product_images").insert(imgs.map((im) => ({ productId: created.id, url: im.url, display_order: im.display_order ?? 0 })))
  }
  return NextResponse.json({ id: created.id })
}
