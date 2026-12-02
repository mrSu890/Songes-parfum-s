import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"

export const runtime = "nodejs"

const BUCKET = "media"

/* Envoi d'une image (mails, newsletter) vers Supabase. Le bucket « media » est créé s'il manque. */
export async function POST(req: Request) {
  try {
    const form = await req.formData()
    const file = form.get("file") as File | null
    if (!file) return NextResponse.json({ error: "Fichier manquant" }, { status: 400 })
    if (file.size > 4 * 1024 * 1024) return NextResponse.json({ error: "Fichier trop lourd (4 Mo maximum)" }, { status: 400 })

    const dot = file.name.lastIndexOf(".")
    const ext = dot >= 0 ? file.name.slice(dot + 1).toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 5) : ""
    const path = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}${ext ? "." + ext : ""}`
    const buffer = Buffer.from(await file.arrayBuffer())

    let { error } = await supabaseAdmin.storage.from(BUCKET).upload(path, buffer, { contentType: file.type || undefined, upsert: false })
    if (error && /not found|bucket/i.test(error.message)) {
      await supabaseAdmin.storage.createBucket(BUCKET, { public: true })
      ;({ error } = await supabaseAdmin.storage.from(BUCKET).upload(path, buffer, { contentType: file.type || undefined, upsert: false }))
    }
    if (error) return NextResponse.json({ error: error.message }, { status: 500 })

    const { data } = supabaseAdmin.storage.from(BUCKET).getPublicUrl(path)
    return NextResponse.json({ url: data.publicUrl })
  } catch (e) {
    console.error(e)
    return NextResponse.json({ error: "Envoi impossible" }, { status: 500 })
  }
}
