import { getAppointment } from "@/lib/appointments"
import { BUSINESS } from "@/lib/business"
import { shopAddress } from "@/lib/appointmentMail"
import { SITE_URL } from "@/lib/emailBlocks"

export const runtime = "nodejs"

const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "")
const esc = (s: string) => s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\n/g, "\\n")

/* « Ajouter à mon calendrier » : fichier .ics du rendez-vous */
export async function GET(_req: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params
  if (!/^[0-9a-f-]{36}$/i.test(token)) return new Response("Not found", { status: 404 })
  const a = await getAppointment({ token })
  if (!a || a.status === "cancelled") return new Response("Not found", { status: 404 })
  const title = `${a.appointment_services?.name ?? "Rendez-vous"} — ${BUSINESS.name}`
  const ics = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Songes parfumes//RDV//FR",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    "BEGIN:VEVENT",
    `UID:${a.id}@songes-parfumes`,
    `DTSTAMP:${stamp(new Date().toISOString())}`,
    `DTSTART:${stamp(a.start_at)}`,
    `DTEND:${stamp(a.end_at)}`,
    `SUMMARY:${esc(title)}`,
    `LOCATION:${esc(shopAddress())}`,
    `DESCRIPTION:${esc(`Gérer le rendez-vous : ${SITE_URL}/rendez-vous/gerer/${a.token}`)}`,
    "END:VEVENT",
    "END:VCALENDAR",
  ].join("\r\n")
  return new Response(ics, {
    headers: { "Content-Type": "text/calendar; charset=utf-8", "Content-Disposition": 'attachment; filename="rendez-vous.ics"' },
  })
}
