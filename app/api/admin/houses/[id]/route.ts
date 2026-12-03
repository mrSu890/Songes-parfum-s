import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { HOUSE_COLUMNS, belongsTo, houseKey } from "@/lib/houses"

export const runtime = "nodejs"

const text = (v: unknown, max = 4000) => {
  const s = typeof v === "string" ? v.trim().slice(0, max) : ""
  return s || null
}

async function productsOf(house: { name: string; slug: string }) {
  const { data } = await supabaseAdmin
    .from("products")
    .select("id, name, slug, brand, is_hidden, is_archived, coming_soon, product_images(url, display_order)")
    .order("name")
  const all = (data ?? []).map((p: any) => {
    const imgs = [...(p.product_images ?? [])].sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))
    return { id: p.id, name: p.name, slug: p.slug, brand: p.brand ?? "", is_hidden: !!p.is_hidden, is_archived: !!p.is_archived, coming_soon: !!p.coming_soon, thumbnail: imgs[0]?.url ?? null }
  })
  return {
    inside: all.filter((p) => belongsTo(p.brand, house)),
    others: all.filter((p) => !belongsTo(p.brand, house) && !p.is_archived),
  }
}

/* Fiche d'une maison + ses parfums + les autres parfums (pour en ajouter) */
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { data: house, error } = await supabaseAdmin.from("houses").select(HOUSE_COLUMNS).eq("id", id).maybeSingle()
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  if (!house) return NextResponse.json({ error: "Maison introuvable" }, { status: 404 })
  const { inside, others } = await productsOf(house as any)
  return NextResponse.json({ house, products: inside, others })
}

/* Enregistrer la fiche. Si le nom change, les parfums de la maison suivent. */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const body = await req.json().catch(() => null)
  const name = text(body?.name, 120)
  if (!name) return NextResponse.json({ error: "Le nom est obligatoire" }, { status: 400 })

  const { data: before } = await supabaseAdmin.from("houses").select("name, slug").eq("id", id).maybeSingle()
  if (!before) return NextResponse.json({ error: "Maison introuvable" }, { status: 404 })

  const slug = houseKey(name)
  const { data: clash } = await supabaseAdmin.from("houses").select("id").eq("slug", slug).neq("id", id).maybeSingle()
  if (clash) return NextResponse.json({ error: "Une autre maison porte déjà ce nom" }, { status: 400 })

  const update = {
    name,
    slug,
    country: text(body.country, 80),
    city: text(body.city, 80),
    founded: text(body.founded, 40),
    founders: text(body.founders, 300),
    website: text(body.website, 300),
    description: text(body.description, 6000),
    logo_url: text(body.logo_url, 1000),
    image_url: text(body.image_url, 1000),
    is_hidden: !!body.is_hidden,
  }
  const { error } = await supabaseAdmin.from("houses").update(update).eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  if (before.name !== name) {
    const { inside } = await productsOf(before as any)
    if (inside.length) await supabaseAdmin.from("products").update({ brand: name }).in("id", inside.map((p) => p.id))
  }
  return NextResponse.json({ ok: true })
}

/* Supprimer la maison. Les parfums restent, simplement sans maison. */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { data: house } = await supabaseAdmin.from("houses").select("name, slug").eq("id", id).maybeSingle()
  if (!house) return NextResponse.json({ error: "Maison introuvable" }, { status: 404 })
  const { inside } = await productsOf(house as any)
  if (inside.length) await supabaseAdmin.from("products").update({ brand: null }).in("id", inside.map((p) => p.id))
  const { error } = await supabaseAdmin.from("houses").delete().eq("id", id)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true, detached: inside.length })
}
