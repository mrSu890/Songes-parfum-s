import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"

async function houseName(id: string) {
  const { data } = await supabaseAdmin.from("houses").select("name").eq("id", id).maybeSingle()
  return data?.name as string | undefined
}

/* Ajouter des parfums existants à la maison : { ids: number[] } */
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const name = await houseName(id)
  if (!name) return NextResponse.json({ error: "Maison introuvable" }, { status: 404 })
  const body = await req.json().catch(() => null)
  const ids = (Array.isArray(body?.ids) ? body.ids : [body?.productId]).map(Number).filter(Number.isFinite)
  if (!ids.length) return NextResponse.json({ error: "Aucun parfum choisi" }, { status: 400 })
  const { error } = await supabaseAdmin.from("products").update({ brand: name }).in("id", ids)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}

/* Retirer un parfum de la maison (le parfum n'est pas supprimé) : { productId } */
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!(await houseName(id))) return NextResponse.json({ error: "Maison introuvable" }, { status: 404 })
  const body = await req.json().catch(() => null)
  const productId = Number(body?.productId)
  if (!Number.isFinite(productId)) return NextResponse.json({ error: "Parfum manquant" }, { status: 400 })
  const { error } = await supabaseAdmin.from("products").update({ brand: null }).eq("id", productId)
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
