import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"

const MIME: Record<string, string> = {
  jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", webp: "image/webp", gif: "image/gif", avif: "image/avif", svg: "image/svg+xml",
}

/* Logo ou image d'une maison → bucket « media », dossier houses/ */
export async function POST(req: Request) {
  const form = await req.formData()
  const file = form.get("file") as File | null
  const houseId = String(form.get("houseId") ?? "maison")
  if (!file) return NextResponse.json({ error: "Aucun fichier" }, { status: 400 })

  const ext = (file.name.split(".").pop() || "png").toLowerCase()
  const contentType = file.type && file.type.startsWith("image/") ? file.type : MIME[ext] ?? "image/png"
  if (/heic|heif/.test(contentType) || /heic|heif/.test(ext))
    return NextResponse.json({ error: "Format HEIC non supporté : enregistre l'image en JPG ou PNG." }, { status: 400 })
  if (file.size > 8 * 1024 * 1024) return NextResponse.json({ error: "Image trop lourde (8 Mo maximum)" }, { status: 400 })

  const path = `houses/${houseId}-${Date.now()}.${ext}`
  const buffer = Buffer.from(await file.arrayBuffer())
  let { error } = await supabaseAdmin.storage.from("media").upload(path, buffer, { contentType, upsert: false })
  if (error && /not found|bucket/i.test(error.message)) {
    await supabaseAdmin.storage.createBucket("media", { public: true })
    ;({ error } = await supabaseAdmin.storage.from("media").upload(path, buffer, { contentType, upsert: false }))
  }
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  const { data } = supabaseAdmin.storage.from("media").getPublicUrl(path)
  return NextResponse.json({ url: data.publicUrl })
}
