import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { repairImageUrl } from "@/lib/supabaseUrl"
import { isFamilyId } from "@/lib/olfactive"
import { parseNotes, slugify } from "@/lib/perfumes"

export const runtime = "nodejs"

const text = (v: unknown, max = 4000) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : ""
  return s || null
}

/* Enregistre la fiche d'un parfum (textes, notes, prix indicatif, photos dans l'ordre, suggestions). */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const id = Number(body?.id)
  if (!Number.isFinite(id)) return NextResponse.json({ error: "id manquant" }, { status: 400 })

  const name = text(body.name, 120)
  if (!name) return NextResponse.json({ error: "Le nom est obligatoire" }, { status: 400 })

  const slug = slugify(String(body.slug || name)) || `parfum-${id}`
  const { data: clash } = await supabaseAdmin.from("products").select("id").eq("slug", slug).neq("id", id).maybeSingle()
  if (clash) return NextResponse.json({ error: "Cette adresse (slug) est déjà utilisée par un autre parfum" }, { status: 400 })

  const priceRaw = body.price === "" || body.price == null ? null : Number(String(body.price).replace(",", "."))
  if (priceRaw !== null && (!Number.isFinite(priceRaw) || priceRaw < 0)) return NextResponse.json({ error: "Prix invalide" }, { status: 400 })

  const suggestion_ids = Array.isArray(body.suggestion_ids)
    ? body.suggestion_ids.map((x: unknown) => Number(x)).filter((n: number) => Number.isFinite(n) && n !== id).slice(0, 12)
    : []

  const update = {
    name,
    slug,
    brand: text(body.brand, 120),
    concentration: text(body.concentration, 60),
    volume: text(body.volume, 60),
    evocation: text(body.evocation, 300),
    description: text(body.description),
    mood: text(body.mood, 1500),
    olfactive_family: isFamilyId(body.olfactive_family) ? body.olfactive_family : null,
    top_notes: parseNotes(body.top_notes),
    heart_notes: parseNotes(body.heart_notes),
    base_notes: parseNotes(body.base_notes),
    price: priceRaw,
    show_price: !!body.show_price,
    coming_soon: !!body.coming_soon,
    is_hidden: !!body.is_hidden,
    category_id: body.category_id === "" || body.category_id == null ? null : Number(body.category_id),
    display_order: Number.isFinite(Number(body.display_order)) ? Number(body.display_order) : 0,
    suggestion_ids,
  }

  const { error } = await supabaseAdmin.from("products").update(update).eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  // Photos : on remplace la liste par celle de l'éditeur (dans l'ordre)
  if (Array.isArray(body.images)) {
    const urls: string[] = body.images.map((u: unknown) => repairImageUrl(String(u ?? "").trim())).filter(Boolean).slice(0, 20)
    const { error: delErr } = await supabaseAdmin.from("product_images").delete().eq("productId", id)
    if (delErr) return NextResponse.json({ error: delErr.message }, { status: 500 })
    if (urls.length) {
      const { error: insErr } = await supabaseAdmin
        .from("product_images")
        .insert(urls.map((url, i) => ({ productId: id, url, display_order: i })))
      if (insErr) return NextResponse.json({ error: insErr.message }, { status: 500 })
    }
  }

  return NextResponse.json({ ok: true, slug })
}
