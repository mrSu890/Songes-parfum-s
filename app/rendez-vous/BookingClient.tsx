"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useLocale } from "next-intl"
import { CalendarPlus, Check, Clock, Users } from "lucide-react"
import SlotPicker, { type Slot } from "@/components/Booking/SlotPicker"
import { bookingCopy, fmtDay, fmtTime } from "@/components/Booking/copy"
import { familyName } from "@/lib/olfactive"

/* ====================================================================
   PRENDRE RENDEZ-VOUS
   1. la prestation  2. le créneau  3. votre venue (pour qui, envies, boisson)
   4. les coordonnées  → confirmation
   Les réponses de l'étape 3 sont ajoutées en tête du message (lisibles dans l'admin)
   ?parfum=<slug> : le parfum est déjà choisi (depuis une fiche parfum)
   ==================================================================== */

type Service = { id: string; name: string; description: string | null; duration_min: number; capacity: number }
type Perfume = { slug: string; name: string }
type Done = { token: string; start_at: string; first_name: string | null; service: { name: string } | null }

/* ---------- étape « votre venue » : peu de questions, pour garder l'échange en boutique ---------- */
const WELCOME: Record<string, any> = {
  fr: {
    step: "Votre venue",
    intro: "Quelques mots pour bien vous recevoir. Tout est facultatif : le reste, on se le dira en boutique.",
    forWho: "C'est pour",
    who: { me: "Moi", gift: "Offrir" },
    moods: "Ce qui vous attire (3 max.)",
    unsure: "Je ne sais pas encore",
    drink: "Que pouvons-nous vous servir ?",
    drinks: { tea: "Un thé", coffee: "Un café", water: "De l'eau", none: "Rien, merci" },
  },
  nl: {
    step: "Uw bezoek",
    intro: "Een paar woorden om u goed te ontvangen. Alles is optioneel: de rest bespreken we in de winkel.",
    forWho: "Het is voor",
    who: { me: "Mezelf", gift: "Een cadeau" },
    moods: "Wat u aantrekt (max. 3)",
    unsure: "Ik weet het nog niet",
    drink: "Wat mogen we u aanbieden?",
    drinks: { tea: "Thee", coffee: "Koffie", water: "Water", none: "Niets, dank u" },
  },
  en: {
    step: "Your visit",
    intro: "A few words so we can welcome you well. Everything is optional: we'll talk about the rest in store.",
    forWho: "It's for",
    who: { me: "Me", gift: "A gift" },
    moods: "What draws you (3 max.)",
    unsure: "I don't know yet",
    drink: "What can we offer you?",
    drinks: { tea: "A tea", coffee: "A coffee", water: "Water", none: "Nothing, thanks" },
  },
}
// familles proposées (courtes, pour ne pas transformer ça en questionnaire)
const MOODS = ["agrume", "floral", "boise", "ambre", "gourmand", "epice", "cuir", "aromatique"]
// ce que lit l'équipe dans l'admin (toujours en français)
const FR_WHO: Record<string, string> = { me: "pour soi", gift: "pour offrir" }
const FR_DRINK: Record<string, string> = { tea: "thé", coffee: "café", water: "eau", none: "rien" }

const input =
  "w-full rounded-2xl border border-foreground/20 bg-transparent px-4 py-3 text-base outline-none placeholder:opacity-40 focus:border-foreground/60"

export default function BookingClient() {
  const locale = useLocale()
  const c = bookingCopy(locale)
  const params = useSearchParams()
  const [services, setServices] = useState<Service[] | null>(null)
  const [perfumes, setPerfumes] = useState<Perfume[]>([])
  const [service, setService] = useState<Service | null>(null)
  const [slot, setSlot] = useState<Slot | null>(null)
  const [first, setFirst] = useState("")
  const [last, setLast] = useState("")
  const [email, setEmail] = useState("")
  const [phone, setPhone] = useState("")
  const [perfume, setPerfume] = useState(params?.get("parfum") ?? "")
  const [message, setMessage] = useState("")
  const [who, setWho] = useState<string | null>(null)
  const [moods, setMoods] = useState<string[]>([])
  const [drink, setDrink] = useState<string | null>(null)
  const [trap, setTrap] = useState("")
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [done, setDone] = useState<Done | null>(null)
  const [pickerKey, setPickerKey] = useState(0)
  const step2 = useRef<HTMLDivElement | null>(null)
  const step3 = useRef<HTMLDivElement | null>(null)
  const w = WELCOME[locale] ?? WELCOME.fr
  const toggleMood = (m: string) => setMoods((l) => (l.includes(m) ? l.filter((x) => x !== m) : l.length >= 3 ? l : [...l, m]))

  useEffect(() => {
    fetch("/api/booking")
      .then((r) => r.json())
      .then((j) => {
        const list = (j.services ?? []) as Service[]
        setServices(list)
        if (list.length === 1) setService(list[0])
      })
      .catch(() => setServices([]))
    fetch("/api/fetchProducts")
      .then((r) => (r.ok ? r.json() : []))
      .then((list) => setPerfumes((Array.isArray(list) ? list : []).map((p: any) => ({ slug: p.slug, name: p.name }))))
      .catch(() => {})
    // compte connecté : coordonnées déjà remplies
    fetch("/api/profile", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j) => {
        const p = j?.profile
        if (!p) return
        setFirst((v) => v || p.first_name || "")
        setLast((v) => v || p.last_name || "")
        setEmail((v) => v || p.email || "")
        setPhone((v) => v || p.phone || "")
      })
      .catch(() => {})
  }, [])

  const scrollTo = (el: HTMLElement | null) => setTimeout(() => el?.scrollIntoView({ behavior: "smooth", block: "start" }), 80)

  const pickService = (s: Service) => {
    setService(s)
    setSlot(null)
    scrollTo(step2.current)
  }
  const pickSlot = (s: Slot) => {
    setSlot(s)
    scrollTo(step3.current)
  }

  async function submit() {
    if (!service || !slot) return
    if (!first.trim()) return setError(c.needName)
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) return setError(c.badEmail)
    setBusy(true)
    setError(null)
    try {
      const r = await fetch("/api/booking", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          serviceId: service.id,
          start: slot.start,
          firstName: first,
          lastName: last,
          email,
          phone,
          productSlug: perfume || null,
          message: [
            who && `Pour : ${FR_WHO[who]}`,
            moods.length && `Envies : ${moods.map((m) => (m === "?" ? "ne sait pas encore" : familyName(m, "fr") ?? m)).join(", ")}`,
            drink && `Boisson : ${FR_DRINK[drink]}`,
            message.trim(),
          ]
            .filter(Boolean)
            .join("\n"),
          locale,
          website: trap,
        }),
      })
      const j = await r.json().catch(() => null)
      if (r.status === 409) {
        setError(c.full)
        setSlot(null)
        setPickerKey((k) => k + 1)
        scrollTo(step2.current)
        return
      }
      if (!r.ok || !j?.appointment) throw new Error()
      setDone(j.appointment)
      window.scrollTo({ top: 0, behavior: "smooth" })
    } catch {
      setError(c.error)
    } finally {
      setBusy(false)
    }
  }

  const perfumeName = useMemo(() => perfumes.find((p) => p.slug === perfume)?.name ?? null, [perfumes, perfume])
  const pill = (on: boolean) =>
    `cursor-pointer rounded-full border px-4 py-2 text-sm transition active:scale-[0.98] ${on ? "border-foreground bg-foreground text-background" : "border-foreground/25 hover:border-foreground/50"}`
  const label = "font-info text-[11px] uppercase tracking-[0.16em] opacity-60"

  if (done) {
    return (
      <main className="mx-auto w-11/12 max-w-xl pb-28 pt-32 sm:pt-44">
        <span className="flex h-12 w-12 items-center justify-center rounded-full bg-foreground text-background">
          <Check size={22} />
        </span>
        <h1 className="mt-6 text-[32px] leading-tight sm:text-5xl">{c.doneTitle(done.first_name ?? "")}</h1>
        <p className="mt-3 text-sm opacity-70">{c.doneText}</p>
        <div className="mt-8 rounded-3xl border border-foreground/15 p-5">
          <p className="text-base font-medium">{done.service?.name}</p>
          <p className="mt-1 text-sm capitalize">{fmtDay(done.start_at, locale)}</p>
          <p className="text-sm">{fmtTime(done.start_at, locale)}</p>
          {perfumeName && <p className="mt-2 text-xs opacity-60">{perfumeName}</p>}
        </div>
        <div className="mt-6 flex flex-col gap-2.5">
          <a href={`/api/booking/ics/${done.token}`} className="flex h-12 items-center justify-center gap-2 rounded-full bg-foreground text-sm font-medium text-background">
            <CalendarPlus size={17} strokeWidth={1.75} />
            {c.addCal}
          </a>
          <Link href={`/rendez-vous/gerer/${done.token}`} className="flex h-12 items-center justify-center rounded-full border border-foreground/25 text-sm font-medium">
            {c.manage}
          </Link>
          <Link href="/" className="mt-2 text-center text-xs underline underline-offset-4 opacity-60">
            {c.back}
          </Link>
        </div>
      </main>
    )
  }

  return (
    <main className="mx-auto w-11/12 max-w-3xl pb-28 pt-32 sm:pt-44">
      <h1 className="text-[38px] leading-[1.05] sm:text-6xl">{c.title}</h1>
      <p className="mt-4 max-w-xl text-sm leading-relaxed opacity-70">{c.intro}</p>

      {/* 1. prestation */}
      <section className="mt-12">
        <p className={label}>01 — {c.step1}</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {services === null ? (
            <p className="text-sm opacity-60">{c.loading}</p>
          ) : (
            services.map((s) => {
              const on = service?.id === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => pickService(s)}
                  aria-pressed={on}
                  className={`cursor-pointer rounded-3xl border p-5 text-left transition active:scale-[0.99] ${
                    on ? "border-foreground bg-foreground text-background" : "border-foreground/20 hover:border-foreground/50"
                  }`}
                >
                  <span className="block text-base font-medium">{s.name}</span>
                  {s.description && <span className="mt-1 block text-sm opacity-70">{s.description}</span>}
                  <span className="mt-3 flex items-center gap-4 text-xs opacity-70">
                    <span className="flex items-center gap-1.5">
                      <Clock size={13} /> {c.minutes(s.duration_min)}
                    </span>
                    {s.capacity > 1 && (
                      <span className="flex items-center gap-1.5">
                        <Users size={13} /> {c.places(s.capacity)}
                      </span>
                    )}
                  </span>
                </button>
              )
            })
          )}
        </div>
      </section>

      {/* 2. créneau */}
      <section ref={step2} className={`mt-14 scroll-mt-28 transition-opacity ${service ? "" : "pointer-events-none opacity-30"}`}>
        <p className={label}>02 — {c.step2}</p>
        <div className="mt-4">
          {service ? (
            <SlotPicker key={`${service.id}-${pickerKey}`} serviceId={service.id} capacity={service.capacity} selected={slot} onPick={pickSlot} />
          ) : (
            <div className="h-24" />
          )}
        </div>
      </section>

      {/* 3. votre venue */}
      <section ref={step3} className={`mt-14 scroll-mt-28 transition-opacity ${slot ? "" : "pointer-events-none opacity-30"}`}>
        <p className={label}>03 — {w.step}</p>
        <p className="mt-3 max-w-lg text-sm leading-relaxed opacity-70">{w.intro}</p>

        <p className="mt-6 text-xs opacity-60">{w.forWho}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.entries(w.who as Record<string, string>).map(([k, v]) => (
            <button key={k} type="button" className={pill(who === k)} onClick={() => setWho(who === k ? null : k)}>{v}</button>
          ))}
        </div>

        <p className="mt-6 text-xs opacity-60">{w.moods}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {MOODS.map((m) => (
            <button key={m} type="button" className={pill(moods.includes(m))} onClick={() => toggleMood(m)}>{familyName(m, locale) ?? m}</button>
          ))}
          <button type="button" className={pill(moods.includes("?"))} onClick={() => setMoods(moods.includes("?") ? [] : ["?"])}>{w.unsure}</button>
        </div>

        <p className="mt-6 text-xs opacity-60">{w.drink}</p>
        <div className="mt-2 flex flex-wrap gap-2">
          {Object.entries(w.drinks as Record<string, string>).map(([k, v]) => (
            <button key={k} type="button" className={pill(drink === k)} onClick={() => setDrink(drink === k ? null : k)}>{v}</button>
          ))}
        </div>
      </section>

      {/* 4. coordonnées */}
      <section className={`mt-14 scroll-mt-28 transition-opacity ${slot ? "" : "pointer-events-none opacity-30"}`}>
        <p className={label}>04 — {c.step3}</p>
        {slot && service && (
          <p className="mt-3 text-sm">
            <span className="font-medium">{service.name}</span> · <span className="capitalize">{fmtDay(slot.start, locale)}</span> · {fmtTime(slot.start, locale)}
          </p>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input className={input} placeholder={c.firstName} autoComplete="given-name" value={first} onChange={(e) => setFirst(e.target.value)} />
          <input className={input} placeholder={c.lastName} autoComplete="family-name" value={last} onChange={(e) => setLast(e.target.value)} />
          <input className={input} placeholder={c.email} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={input} placeholder={c.phone} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-xs opacity-60">{c.perfume}</span>
            <select className={input} value={perfume} onChange={(e) => setPerfume(e.target.value)}>
              <option value="">{c.perfumeNone}</option>
              {perfumes.map((p) => (
                <option key={p.slug} value={p.slug}>
                  {p.name}
                </option>
              ))}
            </select>
          </label>
          <label className="sm:col-span-2">
            <span className="mb-1.5 block text-xs opacity-60">{c.message}</span>
            <textarea className={`${input} min-h-[96px]`} placeholder={c.messagePh} value={message} onChange={(e) => setMessage(e.target.value)} />
          </label>
          {/* champ caché anti-robots */}
          <input tabIndex={-1} autoComplete="off" aria-hidden="true" className="hidden" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </div>

        {error && <p className="mt-4 text-sm text-red-500">{error}</p>}

        <button
          type="button"
          onClick={submit}
          disabled={!slot || busy}
          className="mt-6 h-12 w-full cursor-pointer rounded-full bg-foreground text-sm font-medium text-background transition active:scale-[0.99] disabled:opacity-40 sm:w-auto sm:px-10"
        >
          {busy ? c.sending : c.confirm}
        </button>
        <p className="mt-3 text-xs opacity-60">
          <Link href="/legal/appointments" className="underline underline-offset-4">
            {c.terms}
          </Link>
        </p>
        <p className="mt-2 text-xs opacity-60">
          <Link href="/auth/signin?next=/rendez-vous" className="underline underline-offset-4">
            {c.account}
          </Link>
        </p>
      </section>
    </main>
  )
}
