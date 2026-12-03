import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { HOUSE_COLUMNS, belongsTo, houseKey } from "@/lib/houses"

export const runtime = "nodejs"

const MISSING = "La table des maisons n'existe pas encore : colle le fichier houses.sql dans Supabase (SQL Editor) puis réessaie."
const missingTable = (msg?: string) => !!msg && /houses|relation|schema cache/i.test(msg)

/* Liste des maisons + nombre de parfums dans chacune */
export async function GET() {
  const [{ data: houses, error }, { data: products }] = await Promise.all([
    supabaseAdmin.from("houses").select(HOUSE_COLUMNS).order("display_order").order("name"),
    supabaseAdmin.from("products").select("id, brand, is_archived"),
  ])
  if (error) return NextResponse.json({ error: missingTable(error.message) ? MISSING : error.message }, { status: 500 })

  const list = (houses ?? []).map((h: any) => ({
    ...h,
    count: (products ?? []).filter((p: any) => !p.is_archived && belongsTo(p.brand, h)).length,
  }))
  // parfums dont la maison n'existe pas (ou est vide)
  const orphans = (products ?? []).filter((p: any) => !p.is_archived && !(houses ?? []).some((h: any) => belongsTo(p.brand, h))).length
  return NextResponse.json({ houses: list, orphans })
}

/* Nouvelle maison */
export async function POST(req: Request) {
  const body = await req.json().catch(() => null)
  const name = String(body?.name ?? "").trim().slice(0, 120)
  if (!name) return NextResponse.json({ error: "Le nom est obligatoire" }, { status: 400 })
  const slug = houseKey(name)
  if (!slug) return NextResponse.json({ error: "Nom invalide" }, { status: 400 })

  const { data: clash } = await supabaseAdmin.from("houses").select("id").eq("slug", slug).maybeSingle()
  if (clash) return NextResponse.json({ error: "Cette maison existe déjà" }, { status: 400 })

  const { data: last } = await supabaseAdmin.from("houses").select("display_order").order("display_order", { ascending: false }).limit(1).maybeSingle()
  const { data, error } = await supabaseAdmin
    .from("houses")
    .insert({ name, slug, display_order: (last?.display_order ?? 0) + 1 })
    .select("id")
    .single()
  if (error || !data) return NextResponse.json({ error: missingTable(error?.message) ? MISSING : error?.message ?? "Création impossible" }, { status: 500 })
  return NextResponse.json({ id: data.id })
}
