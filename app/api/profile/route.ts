import { NextResponse } from "next/server"
import { supabaseServer } from "@/lib/supabaseServer"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { cleanName, cleanPhone } from "@/lib/profile"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

async function currentUser() {
  const supabase = await supabaseServer()
  const {
    data: { user },
  } = await supabase.auth.getUser()
  return user
}

/* Profil du client connecté : prénom, nom, téléphone, e-mail */
export async function GET() {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })

  const { data } = await supabaseAdmin
    .from("profiles")
    .select("first_name, last_name, phone, created_at")
    .eq("id", user.id)
    .maybeSingle()

  const meta = (user.user_metadata ?? {}) as Record<string, unknown>
  return NextResponse.json({
    profile: {
      first_name: data?.first_name ?? (typeof meta.first_name === "string" ? meta.first_name : null) ?? (typeof meta.given_name === "string" ? meta.given_name : null),
      last_name: data?.last_name ?? null,
      phone: data?.phone ?? null,
      email: user.email ?? null,
      created_at: data?.created_at ?? user.created_at ?? null,
    },
  })
}

/* Modifier son profil */
export async function PUT(req: Request) {
  const user = await currentUser()
  if (!user) return NextResponse.json({ error: "Not authenticated" }, { status: 401 })

  const body = await req.json().catch(() => null)
  if (!body) return NextResponse.json({ error: "Requête invalide" }, { status: 400 })

  const patch: Record<string, unknown> = {}
  if ("first_name" in body) patch.first_name = cleanName(body.first_name)
  if ("last_name" in body) patch.last_name = cleanName(body.last_name)
  if ("phone" in body) patch.phone = cleanPhone(body.phone)

  const { error } = await supabaseAdmin
    .from("profiles")
    .upsert({ id: user.id, email: user.email ?? null, ...patch }, { onConflict: "id" })
  if (error) {
    console.error("profile update:", error)
    return NextResponse.json({ error: `Impossible d'enregistrer (${error.message})` }, { status: 500 })
  }
  return NextResponse.json({ ok: true })
}
