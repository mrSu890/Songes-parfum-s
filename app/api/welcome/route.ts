import { NextResponse } from "next/server"
import { cookies } from "next/headers"
import { supabaseServer } from "@/lib/supabaseServer"
import { welcomeIfNeeded } from "@/lib/welcome"

export const runtime = "nodejs"

/* Appelé juste après l'inscription : envoie le mail de bienvenue (une seule fois) */
export async function POST() {
  const supabase = await supabaseServer()
  const { data } = await supabase.auth.getUser()
  if (!data.user) return NextResponse.json({ ok: false }, { status: 401 })
  await welcomeIfNeeded(data.user, (await cookies()).get("NEXT_LOCALE")?.value ?? "fr")
  return NextResponse.json({ ok: true })
}
