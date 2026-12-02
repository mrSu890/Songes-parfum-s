import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { autoSend } from "@/lib/emailScenarios"
import { mailLang } from "@/lib/appointmentMail"

/* Mail « Bienvenue » à la création d'un compte (une seule fois par compte) */
export async function welcomeIfNeeded(user: { id: string; email?: string | null; user_metadata?: Record<string, unknown> }, locale?: string | null) {
  try {
    if (!user.email) return
    const { data } = await supabaseAdmin.from("profiles").select("welcomed_at, first_name, created_at").eq("id", user.id).maybeSingle()
    if (!data || data.welcomed_at) return
    // seulement pour les comptes récents (pas pour les anciens comptes qui se reconnectent)
    if (data.created_at && Date.now() - Date.parse(data.created_at) > 7 * 86400e3) {
      await supabaseAdmin.from("profiles").update({ welcomed_at: new Date().toISOString() }).eq("id", user.id)
      return
    }
    const { data: claimed } = await supabaseAdmin
      .from("profiles")
      .update({ welcomed_at: new Date().toISOString() })
      .eq("id", user.id)
      .is("welcomed_at", null)
      .select("id")
    if (!claimed?.length) return
    const meta = user.user_metadata ?? {}
    const first = data.first_name || (typeof meta.first_name === "string" ? meta.first_name : "") || (typeof meta.given_name === "string" ? meta.given_name : "")
    await autoSend("welcome", { email: user.email, lang: mailLang(locale), locale: locale ?? "fr", vars: { prenom: first } })
  } catch (e) {
    console.error("welcome:", e)
  }
}
