import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { APPT_COLUMNS, adminAppt, type ApptRow } from "@/lib/appointments"

export const runtime = "nodejs"
export const dynamic = "force-dynamic"

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/* FICHE CLIENT : identité, rendez-vous, liste « à essayer », parfums aimés, notes, newsletter */
export async function GET(req: Request) {
  const email = (new URL(req.url).searchParams.get("email") ?? "").trim().toLowerCase()
  if (!EMAIL.test(email)) return NextResponse.json({ error: "E-mail invalide" }, { status: 400 })

  const [prof, appts, note, sub] = await Promise.all([
    supabaseAdmin.from("profiles").select("id, first_name, last_name, phone, created_at, role").eq("email", email).maybeSingle(),
    supabaseAdmin.from("appointments").select(APPT_COLUMNS).eq("email", email).order("start_at", { ascending: false }).limit(200),
    supabaseAdmin.from("customer_notes").select("notes, liked_product_ids, updated_at").eq("email", email).maybeSingle(),
    supabaseAdmin.from("newsletter_subscribers").select("subscribed_at, unsubscribed_at").eq("email", email).maybeSingle(),
  ])
  const list = ((appts.data ?? []) as unknown as ApptRow[]).map(adminAppt)
  const userId: string | null = prof.data?.id ?? null

  let tryList: { id: number; name: string; slug: string; image: string | null; added_at: string }[] = []
  if (userId) {
    const { data } = await supabaseAdmin.from("wishlist").select("created_at, products (id, name, slug, product_images (url, display_order))").eq("user_id", userId).order("created_at", { ascending: false })
    tryList = ((data ?? []) as any[])
      .filter((w) => w.products)
      .map((w) => ({
        id: w.products.id,
        name: w.products.name,
        slug: w.products.slug,
        image: [...(w.products.product_images ?? [])].sort((a: any, b: any) => (a.display_order ?? 0) - (b.display_order ?? 0))[0]?.url ?? null,
        added_at: w.created_at,
      }))
  }

  const likedIds: number[] = Array.isArray(note.data?.liked_product_ids) ? note.data!.liked_product_ids.map(Number) : []
  let liked: { id: number; name: string }[] = []
  if (likedIds.length) {
    const { data } = await supabaseAdmin.from("products").select("id, name").in("id", likedIds)
    const by = new Map((data ?? []).map((p: any) => [Number(p.id), p.name as string]))
    liked = likedIds.filter((i) => by.has(i)).map((i) => ({ id: i, name: by.get(i)! }))
  }

  const fromAppt = list[0]
  return NextResponse.json({
    email,
    first_name: prof.data?.first_name ?? fromAppt?.first_name ?? null,
    last_name: prof.data?.last_name ?? fromAppt?.last_name ?? null,
    phone: prof.data?.phone ?? list.find((a) => a.phone)?.phone ?? null,
    hasAccount: !!prof.data,
    since: prof.data?.created_at ?? list[list.length - 1]?.created_at ?? null,
    subscribed: !!sub.data && !sub.data.unsubscribed_at,
    appointments: list,
    tryList,
    liked,
    notes: note.data?.notes ?? "",
    notesUpdatedAt: note.data?.updated_at ?? null,
  })
}

/* PUT { email, notes?, liked_product_ids? } */
export async function PUT(req: Request) {
  const b = await req.json().catch(() => null)
  const email = String(b?.email ?? "").trim().toLowerCase()
  if (!EMAIL.test(email)) return NextResponse.json({ error: "E-mail invalide" }, { status: 400 })
  const row: Record<string, unknown> = { email, updated_at: new Date().toISOString() }
  if (typeof b.notes === "string") row.notes = b.notes.slice(0, 8000)
  if (Array.isArray(b.liked_product_ids)) row.liked_product_ids = b.liked_product_ids.map(Number).filter((n: number) => Number.isFinite(n)).slice(0, 100)
  const { error } = await supabaseAdmin.from("customer_notes").upsert(row, { onConflict: "email" })
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })
  return NextResponse.json({ ok: true })
}
