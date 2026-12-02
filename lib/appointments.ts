import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { autoSend } from "@/lib/emailScenarios"
import { apptVars, mailLang } from "@/lib/appointmentMail"

/* ====================================================================
   RENDEZ-VOUS : lecture d'un rendez-vous et mails qui l'accompagnent
   ==================================================================== */

export const APPT_COLUMNS =
  "id, service_id, start_at, end_at, status, user_id, email, first_name, last_name, phone, product_id, message, locale, token, staff_note, source, created_at, cancelled_at, appointment_services (id, name, duration_min), products (id, name, slug)"

export type ApptRow = {
  id: string
  service_id: string | null
  start_at: string
  end_at: string
  status: "confirmed" | "honored" | "cancelled" | "no_show"
  user_id: string | null
  email: string
  first_name: string | null
  last_name: string | null
  phone: string | null
  product_id: number | null
  message: string | null
  locale: string | null
  token: string
  staff_note: string | null
  source: string
  created_at: string
  cancelled_at: string | null
  appointment_services: { id: string; name: string; duration_min: number } | null
  products: { id: number; name: string; slug: string } | null
}

export async function getAppointment(by: { id?: string; token?: string }): Promise<ApptRow | null> {
  let q = supabaseAdmin.from("appointments").select(APPT_COLUMNS)
  if (by.id) q = q.eq("id", by.id)
  else if (by.token) q = q.eq("token", by.token)
  else return null
  const { data } = await q.maybeSingle()
  return (data as unknown as ApptRow) ?? null
}

/** Mail lié à un rendez-vous (ne fait jamais échouer l'action) */
export async function apptMail(kind: "appointment_confirmed" | "appointment_cancelled", a: ApptRow) {
  if (!a.email) return
  await autoSend(kind, {
    email: a.email,
    lang: mailLang(a.locale),
    locale: a.locale,
    vars: apptVars({ ...a, service_name: a.appointment_services?.name, product_name: a.products?.name }),
  })
}

/** Ce que voit le client (jamais l'e-mail d'un autre, ni la note de l'équipe) */
export function publicAppt(a: ApptRow) {
  return {
    id: a.id,
    token: a.token,
    start_at: a.start_at,
    end_at: a.end_at,
    status: a.status,
    first_name: a.first_name,
    service: a.appointment_services ? { id: a.appointment_services.id, name: a.appointment_services.name } : null,
    product: a.products ? { name: a.products.name, slug: a.products.slug } : null,
    message: a.message,
  }
}

/** Ce que voit l'équipe dans l'admin */
export function adminAppt(a: ApptRow) {
  return {
    id: a.id,
    start_at: a.start_at,
    end_at: a.end_at,
    status: a.status,
    name: [a.first_name, a.last_name].filter(Boolean).join(" ") || null,
    first_name: a.first_name,
    last_name: a.last_name,
    email: a.email,
    phone: a.phone,
    service: a.appointment_services?.name ?? null,
    service_id: a.service_id,
    product: a.products?.name ?? null,
    product_id: a.product_id,
    message: a.message,
    staff_note: a.staff_note,
    source: a.source,
    created_at: a.created_at,
  }
}

