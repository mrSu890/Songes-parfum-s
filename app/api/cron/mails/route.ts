import { NextResponse } from "next/server"
import { supabaseAdmin } from "@/lib/supabaseAdmin"
import { autoSend } from "@/lib/emailScenarios"
import { loadCustomers } from "@/lib/customers"
import { SITE_URL } from "@/lib/emailBlocks"
import { BUSINESS } from "@/lib/business"
import { SHOP_TZ, apptVars, mailLang } from "@/lib/appointmentMail"

export const runtime = "nodejs"
export const maxDuration = 60

/* ====================================================================
   TÂCHE QUOTIDIENNE (vercel.json, chaque matin)
   - rappel des rendez-vous de demain
   - mail « après la visite » pour les rendez-vous honorés
   - clients inactifs (désactivé par défaut dans Admin > Mails)
   Sans danger si elle tourne plusieurs fois (chaque envoi est noté).
   ==================================================================== */

const APPT_SELECT = "id, email, first_name, locale, start_at, token, status, appointment_services (name), products (name)"

// date du jour à Bruxelles, décalée de n jours, au format AAAA-MM-JJ
function shopDay(offset = 0) {
  const d = new Date(Date.now() + offset * 86400e3)
  return new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(d)
}

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET
  if (secret && req.headers.get("authorization") !== `Bearer ${secret}`) return NextResponse.json({ error: "Forbidden" }, { status: 403 })

  // 1) rappels : rendez-vous confirmés de demain (heure de Bruxelles), pas encore rappelés
  let reminders = 0
  try {
    const tomorrow = shopDay(1)
    const { data } = await supabaseAdmin
      .from("appointments")
      .select(APPT_SELECT)
      .eq("status", "confirmed")
      .is("reminder_sent_at", null)
      .gte("start_at", new Date(Date.now() + 2 * 3600e3).toISOString())
      .lte("start_at", new Date(Date.now() + 60 * 3600e3).toISOString())
      .limit(300)
    for (const a of (data ?? []) as any[]) {
      const day = new Intl.DateTimeFormat("en-CA", { timeZone: SHOP_TZ, year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date(a.start_at))
      if (day !== tomorrow || !a.email) continue
      await supabaseAdmin.from("appointments").update({ reminder_sent_at: new Date().toISOString() }).eq("id", a.id)
      await autoSend("appointment_reminder", {
        email: a.email,
        lang: mailLang(a.locale),
        locale: a.locale,
        vars: apptVars({ ...a, service_name: a.appointment_services?.name, product_name: a.products?.name }),
      })
      reminders++
    }
  } catch (e) {
    console.error("cron reminders:", e)
  }

  // 2) après la visite : rendez-vous honorés, passés depuis au moins 12 h (et moins de 10 jours)
  let followups = 0
  try {
    const { data } = await supabaseAdmin
      .from("appointments")
      .select(APPT_SELECT)
      .eq("status", "honored")
      .is("followup_sent_at", null)
      .lte("start_at", new Date(Date.now() - 12 * 3600e3).toISOString())
      .gte("start_at", new Date(Date.now() - 10 * 86400e3).toISOString())
      .limit(200)
    for (const a of (data ?? []) as any[]) {
      if (!a.email) continue
      await supabaseAdmin.from("appointments").update({ followup_sent_at: new Date().toISOString() }).eq("id", a.id)
      const vars = apptVars({ ...a, service_name: a.appointment_services?.name, product_name: a.products?.name })
      const url = BUSINESS.reviewUrl || `${SITE_URL}/rendez-vous`
      await autoSend("appointment_followup", { email: a.email, lang: mailLang(a.locale), locale: a.locale, vars: { ...vars, url, lien: url } })
      followups++
    }
  } catch (e) {
    console.error("cron followups:", e)
  }

  // 3) clients inactifs : un mail au plus tous les 6 mois, 30 par jour maximum, seulement aux inscrits à la newsletter
  let winback = 0
  try {
    const { data: logRow } = await supabaseAdmin.from("email_templates").select("data").eq("key", "winback_sent").maybeSingle()
    const log: Record<string, string> = (logRow?.data as Record<string, string>) ?? {}
    const cutoff = Date.now() - 180 * 86400e3
    const risk = (await loadCustomers()).filter((c) => c.segment === "risk" && c.subscribed && !(log[c.email] && Date.parse(log[c.email]) > cutoff)).slice(0, 30)
    if (risk.length) {
      const { data: subs } = await supabaseAdmin.from("newsletter_subscribers").select("email, token, locale").in("email", risk.map((c) => c.email)).is("unsubscribed_at", null)
      const by = new Map((subs ?? []).map((x: any) => [String(x.email).toLowerCase(), x]))
      for (const c of risk) {
        const sub: any = by.get(c.email)
        if (!sub) continue
        log[c.email] = new Date().toISOString()
        await autoSend("winback", { email: c.email, lang: mailLang(sub.locale), locale: sub.locale, vars: { prenom: c.first_name ?? "" }, unsubUrl: `${SITE_URL}/api/newsletter/unsubscribe?t=${sub.token}` })
        winback++
      }
      await supabaseAdmin.from("email_templates").upsert({ key: "winback_sent", data: log, updated_at: new Date().toISOString() })
    }
  } catch (e) {
    console.error("cron winback:", e)
  }

  return NextResponse.json({ reminders, followups, winback })
}
