"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { useSearchParams } from "next/navigation"
import { useLocale } from "next-intl"
import { Ban, CalendarPlus, Check, Clock, Coffee, Gift, GlassWater, Leaf, MapPin, MessageCircle, User, Users } from "lucide-react"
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
    title: "Réserver",
    tagline: ["Offert", "Sans engagement", "Place du Châtelain 22"],
    s1: "L'expérience", s2: "Le moment", s3: "Pour vous recevoir", s4: "Vous",
    forWho: "Pour",
    who: { me: "Moi", gift: "Offrir" },
    moods: "Envies",
    drink: "À boire",
    drinks: { tea: "Thé", coffee: "Café", water: "Eau", none: "Rien" },
    group: (n: number) => `Jusqu'à ${n}`,
    addMsg: "Ajouter un mot",
    perfume: "Parfum à essayer",
  },
  nl: {
    title: "Reserveren",
    tagline: ["Gratis", "Vrijblijvend", "Place du Châtelain 22"],
    s1: "De ervaring", s2: "Het moment", s3: "Om u te ontvangen", s4: "U",
    forWho: "Voor",
    who: { me: "Mezelf", gift: "Cadeau" },
    moods: "Voorkeuren",
    drink: "Drankje",
    drinks: { tea: "Thee", coffee: "Koffie", water: "Water", none: "Niets" },
    group: (n: number) => `Tot ${n}`,
    addMsg: "Een woordje toevoegen",
    perfume: "Parfum om te proberen",
  },
  en: {
    title: "Book",
    tagline: ["Free", "No obligation", "Place du Châtelain 22"],
    s1: "The experience", s2: "The time", s3: "To welcome you", s4: "You",
    forWho: "For",
    who: { me: "Me", gift: "A gift" },
    moods: "Leanings",
    drink: "Drink",
    drinks: { tea: "Tea", coffee: "Coffee", water: "Water", none: "Nothing" },
    group: (n: number) => `Up to ${n}`,
    addMsg: "Add a note",
    perfume: "Perfume to try",
  },
}
const WHO_ICON: Record<string, any> = { me: User, gift: Gift }
const DRINK_ICON: Record<string, any> = { tea: Leaf, coffee: Coffee, water: GlassWater, none: Ban }
// une photo par prestation (dans l'ordre de l'admin)
const SERVICE_IMAGES = ["/images/flacons-1.jpg", "/images/niche-2.jpg", "/images/etagere-1.jpg", "/images/niche-3.jpg"]
const fade = { background: "linear-gradient(to top, rgba(22,20,15,0.62) 0%, rgba(22,20,15,0.3) 40%, rgba(22,20,15,0) 100%)" }

// familles proposées (courtes, pour ne pas transformer ça en questionnaire)
const MOODS = ["agrume", "floral", "boise", "ambre", "gourmand", "epice"]
// ce que lit l'équipe dans l'admin (toujours en français)
const FR_WHO: Record<string, string> = { me: "pour soi", gift: "pour offrir" }
const FR_DRINK: Record<string, string> = { tea: "thé", coffee: "café", water: "eau", none: "rien" }

const input =
  "w-full rounded-2xl border border-foreground/30 bg-transparent px-4 py-3 text-base text-foreground outline-none placeholder:text-foreground/55 focus:border-foreground/70"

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
  const [showMsg, setShowMsg] = useState(false)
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
            moods.length && `Envies : ${moods.map((m) => familyName(m, "fr") ?? m).join(", ")}`,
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
    `inline-flex cursor-pointer items-center gap-2 rounded-full border px-4 py-2.5 text-sm transition active:scale-[0.98] ${on ? "border-foreground bg-foreground text-background" : "border-foreground/30 text-foreground hover:border-foreground/60"}`
  const label = "text-[11px] uppercase tracking-[0.18em] text-foreground/75"
  const Step = ({ n, title }: { n: number; title: string }) => (
    <p className={`${label} flex items-center gap-3`}>
      <span className="flex h-6 w-6 items-center justify-center rounded-full border border-foreground/40 text-[10px] tracking-normal">{n}</span>
      {title}
    </p>
  )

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
    <main className="mx-auto w-11/12 max-w-3xl pb-28 pt-24 sm:pt-32">
      {/* en-tête en image */}
      <div className="relative aspect-[4/3] overflow-hidden rounded-[28px] sm:aspect-[21/9]">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/images/boutique-1.jpg" alt="" className="absolute inset-0 h-full w-full object-cover" />
        <span aria-hidden className="absolute inset-x-0 bottom-0 h-[70%]" style={fade} />
        <div className="absolute inset-x-5 bottom-5 text-[#f3ecdc]">
          <h1 className="text-[40px] leading-none sm:text-6xl" style={{ color: "#f3ecdc" }}>{w.title}</h1>
          <p className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] uppercase tracking-[0.16em]" style={{ color: "#f3ecdc" }}>
            {w.tagline.map((t: string, i: number) => (
              <span key={t} className="flex items-center gap-1.5">
                {i === 2 && <MapPin size={12} />}
                {t}
              </span>
            ))}
          </p>
        </div>
      </div>

      {/* 1. prestation */}
      <section className="mt-12">
        <Step n={1} title={w.s1} />
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
          {services === null ? (
            <p className="text-sm text-foreground/75">{c.loading}</p>
          ) : (
            services.map((s, i) => {
              const on = service?.id === s.id
              return (
                <button
                  key={s.id}
                  type="button"
                  onClick={() => pickService(s)}
                  aria-pressed={on}
                  className={`group relative aspect-[4/5] cursor-pointer overflow-hidden rounded-[24px] text-left transition active:scale-[0.99] ${on ? "ring-2 ring-foreground ring-offset-2 ring-offset-background" : ""}`}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={SERVICE_IMAGES[i % SERVICE_IMAGES.length]} alt="" className="absolute inset-0 h-full w-full object-cover" />
                  <span aria-hidden className="absolute inset-x-0 bottom-0 h-[65%]" style={fade} />
                  {on && (
                    <span className="absolute right-3 top-3 flex h-7 w-7 items-center justify-center rounded-full bg-[#f3ecdc] text-[#23251b]">
                      <Check size={15} />
                    </span>
                  )}
                  <span className="absolute inset-x-3 bottom-3" style={{ color: "#f3ecdc" }}>
                    <span className="font-serif-title block text-[18px] leading-tight" style={{ color: "#f3ecdc" }}>{s.name}</span>
                    <span className="mt-1.5 flex items-center gap-3 text-[11px]" style={{ color: "#f3ecdc" }}>
                      <span className="flex items-center gap-1">
                        <Clock size={12} /> {c.minutes(s.duration_min)}
                      </span>
                      {s.capacity >= 3 && (
                        <span className="flex items-center gap-1">
                          <Users size={12} /> {w.group(s.capacity)}
                        </span>
                      )}
                    </span>
                  </span>
                </button>
              )
            })
          )}
        </div>
      </section>

      {/* 2. créneau */}
      <section ref={step2} className={`mt-12 scroll-mt-28 transition-opacity ${service ? "" : "pointer-events-none opacity-40"}`}>
        <Step n={2} title={w.s2} />
        <div className="mt-4">
          {service ? (
            <SlotPicker key={`${service.id}-${pickerKey}`} serviceId={service.id} capacity={service.capacity} selected={slot} onPick={pickSlot} />
          ) : (
            <div className="h-16" />
          )}
        </div>
      </section>

      {/* 3. pour vous recevoir : 3 petites questions, tout est facultatif */}
      <section ref={step3} className={`mt-12 scroll-mt-28 transition-opacity ${slot ? "" : "pointer-events-none opacity-40"}`}>
        <Step n={3} title={w.s3} />
        <div className="mt-5 space-y-5">
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-16 text-xs text-foreground/75">{w.forWho}</span>
            {Object.entries(w.who as Record<string, string>).map(([k, v]) => {
              const Icon = WHO_ICON[k]
              return (
                <button key={k} type="button" className={pill(who === k)} onClick={() => setWho(who === k ? null : k)}>
                  <Icon size={15} strokeWidth={1.6} /> {v}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-16 text-xs text-foreground/75">{w.drink}</span>
            {Object.entries(w.drinks as Record<string, string>).map(([k, v]) => {
              const Icon = DRINK_ICON[k]
              return (
                <button key={k} type="button" className={pill(drink === k)} onClick={() => setDrink(drink === k ? null : k)}>
                  <Icon size={15} strokeWidth={1.6} /> {v}
                </button>
              )
            })}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <span className="w-16 text-xs text-foreground/75">{w.moods}</span>
            {MOODS.map((m) => (
              <button key={m} type="button" className={pill(moods.includes(m))} onClick={() => toggleMood(m)}>
                {familyName(m, locale) ?? m}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* 4. coordonnées */}
      <section className={`mt-12 scroll-mt-28 transition-opacity ${slot ? "" : "pointer-events-none opacity-40"}`}>
        <Step n={4} title={w.s4} />
        {slot && service && (
          <p className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-foreground/20 px-4 py-3 text-sm">
            <span className="font-medium">{service.name}</span>
            <span className="capitalize">{fmtDay(slot.start, locale)}</span>
            <span className="flex items-center gap-1"><Clock size={13} /> {fmtTime(slot.start, locale)}</span>
          </p>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          <input className={input} placeholder={c.firstName} autoComplete="given-name" value={first} onChange={(e) => setFirst(e.target.value)} />
          <input className={input} placeholder={c.email} type="email" inputMode="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
          <input className={`${input} sm:col-span-2`} placeholder={c.phone} type="tel" inputMode="tel" autoComplete="tel" value={phone} onChange={(e) => setPhone(e.target.value)} />
          {perfumeName && (
            <p className="text-sm text-foreground/80 sm:col-span-2">
              {w.perfume} : <span className="font-medium">{perfumeName}</span>
            </p>
          )}
          {showMsg ? (
            <textarea className={`${input} min-h-[96px] sm:col-span-2`} autoFocus placeholder={c.messagePh} value={message} onChange={(e) => setMessage(e.target.value)} />
          ) : (
            <button type="button" onClick={() => setShowMsg(true)} className="flex cursor-pointer items-center gap-2 text-sm text-foreground/80 sm:col-span-2">
              <MessageCircle size={15} strokeWidth={1.6} /> {w.addMsg}
            </button>
          )}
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
        <p className="mt-4 text-xs text-foreground/70">
          <Link href="/legal/appointments" className="underline underline-offset-4">
            {c.terms}
          </Link>
        </p>
      </section>
    </main>
  )
}
