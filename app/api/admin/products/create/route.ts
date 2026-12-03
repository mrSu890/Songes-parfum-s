import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { slugify } from "@/lib/perfumes"
import { isFamilyId } from "@/lib/olfactive"

export const runtime = "nodejs"

// Création rapide d'un parfum (masqué tant qu'il n'est pas complété)
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const name = String(body?.name ?? "").trim().slice(0, 120)
  if (!name) return NextResponse.json({ error: "Le nom est obligatoire" }, { status: 400 })

  // adresse unique : nom, nom-2, nom-3…
  const base = slugify(name) || "parfum"
  let slug = base
  for (let i = 2; i < 50; i++) {
    const { data } = await supabaseAdmin.from("products").select("id").eq("slug", slug).maybeSingle()
    if (!data) break
    slug = `${base}-${i}`
  }

  const { data, error } = await supabaseAdmin
    .from("products")
    .insert({
      name,
      slug,
      brand: String(body?.brand ?? "").trim() || null,
      concentration: String(body?.concentration ?? "").trim().slice(0, 60) || null,
      volume: String(body?.volume ?? "").trim().slice(0, 60) || null,
      olfactive_family: isFamilyId(body?.olfactive_family) ? body.olfactive_family : null,
      category_id: Number.isFinite(Number(body?.category_id)) && body?.category_id !== null && body?.category_id !== "" ? Number(body.category_id) : null,
      is_hidden: true,
    })
    .select("id")
    .single()

  if (error || !data) return NextResponse.json({ error: error?.message ?? "Création impossible" }, { status: 500 })
  return NextResponse.json({ id: data.id, slug })
}
