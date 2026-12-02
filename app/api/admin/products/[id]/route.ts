import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { NextResponse } from "next/server"

export const runtime = "nodejs"

// Fiche complète d'un parfum pour l'éditeur de l'admin
export async function GET(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const { data, error } = await supabaseAdmin
    .from("products")
    .select("*, product_images (id, url, display_order)")
    .eq("id", id)
    .single()

  if (error || !data) return NextResponse.json({ error: error?.message ?? "Parfum introuvable" }, { status: 404 })

  const product = data as any
  return NextResponse.json({
    ...product,
    product_images: [...(product.product_images ?? [])].sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0)),
    suggestion_ids: Array.isArray(product.suggestion_ids) ? product.suggestion_ids : [],
  })
}
