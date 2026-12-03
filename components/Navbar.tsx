"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform } from "framer-motion"
import { useLocale } from "next-intl"
import { Moon, Search, Sun, SunMoon, UserRound, X } from "lucide-react"
import { DOOR, DoorMark, Wordmark } from "@/components/Brand/Logo"
import SearchOverlay from "./SearchOverlay"
import RowMemory from "./RowMemory"
import { usePopupClaim } from "@/lib/popups"
import { applyTheme, readTheme, type ThemeChoice } from "@/lib/theme"
import { locales } from "@/i18n/routing"

/* ====================================================================
   LA PORTE (menu)
   Le logo plein est une porte en arc. On touche la porte de gauche :
   elle grandit, toujours avec la même forme, jusqu'à recouvrir tout l'écran,
   et le menu apparaît dedans (blocs-images arrondis).
   - accueil (<Navbar home />) : le site s'ouvre sur le logo plein, au centre,
     avec « Poussez la porte »
   - autres pages : un petit logo plein en haut, qui ouvre le même menu
   La forme est recalculée à chaque image : le mouvement reste fluide.
   Réglage : SPRING (souplesse), SMALL_W (taille du petit logo des pages).
   ==================================================================== */

const SPRING = { type: "spring" as const, stiffness: 110, damping: 22, mass: 1 }
const SMALL_W = 24 // largeur du petit logo en haut des pages (px)
const ARCH_RATIO = DOOR.shoulder / (DOOR.leftW / 2) // hauteur de l'arrondi / demi-largeur
const K = 0.5523 // courbe de Bézier ≈ quart d'ellipse

type Box = { x: number; y: number; w: number; h: number }

/** Contour de la porte de gauche (même forme que dans le logo) */
function doorPath({ x, y, w, h }: Box) {
  const rx = w / 2
  const ry = rx * ARCH_RATIO
  const sh = y + ry
  const cx = x + rx
  const f = (n: number) => n.toFixed(2)
  return `M${f(x)} ${f(y + h)}V${f(sh)}C${f(x)} ${f(sh - K * ry)} ${f(cx - K * rx)} ${f(y)} ${f(cx)} ${f(y)}C${f(cx + K * rx)} ${f(y)} ${f(x + w)} ${f(sh - K * ry)} ${f(x + w)} ${f(sh)}V${f(y + h)}Z`
}

/** La porte assez grande pour couvrir tout l'écran (coins du haut compris) */
function fullBox(W: number, H: number): Box {
  const w = W * 1.6
  const ry = (w / 2) * ARCH_RATIO
  const y = -0.23 * ry - 16
  return { x: W / 2 - w / 2, y, w, h: H + 24 - y }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

/* ---------- textes du menu ---------- */

type Item = { href: string; label: string; sub?: string; image: string; wide?: boolean }

const COPY: Record<string, {
  open: string
  close: string
  hint: string
  items: Item[]
  account: string
  search: string
  theme: Record<ThemeChoice, string>
  more: string
}> = {
  fr: {
    open: "Pousser la porte",
    close: "Fermer",
    hint: "Poussez la porte",
    items: [
      { href: "/rendez-vous", label: "Réserver une expérience", sub: "Conseil, découverte, atelier", image: "/images/niche-1.jpg", wide: true },
      { href: "/parfums", label: "Nos parfums", image: "/images/menu-parfums.jpg" },
      { href: "/maisons", label: "Nos maisons", image: "/images/niche-2.jpg" },
      { href: "/about", label: "Notre histoire", image: "/images/tolga.jpg" },
      { href: "/conseil", label: "Trouver mon parfum", image: "/images/menu-conseil.jpg" },
    ],
    account: "Mon compte",
    search: "Rechercher",
    theme: { auto: "Auto", light: "Jour", dark: "Nuit" },
    more: "Sélections",
  },
  nl: {
    open: "De deur openduwen",
    close: "Sluiten",
    hint: "Duw de deur open",
    items: [
      { href: "/rendez-vous", label: "Een ervaring reserveren", sub: "Advies, ontdekking, workshop", image: "/images/niche-1.jpg", wide: true },
      { href: "/parfums", label: "Onze parfums", image: "/images/menu-parfums.jpg" },
      { href: "/maisons", label: "Onze huizen", image: "/images/niche-2.jpg" },
      { href: "/about", label: "Ons verhaal", image: "/images/tolga.jpg" },
      { href: "/conseil", label: "Mijn parfum vinden", image: "/images/menu-conseil.jpg" },
    ],
    account: "Mijn account",
    search: "Zoeken",
    theme: { auto: "Auto", light: "Dag", dark: "Nacht" },
    more: "Selecties",
  },
  en: {
    open: "Push the door",
    close: "Close",
    hint: "Push the door",
    items: [
      { href: "/rendez-vous", label: "Book an experience", sub: "Advice, discovery, workshop", image: "/images/niche-1.jpg", wide: true },
      { href: "/parfums", label: "Our perfumes", image: "/images/menu-parfums.jpg" },
      { href: "/maisons", label: "Our houses", image: "/images/niche-2.jpg" },
      { href: "/about", label: "Our story", image: "/images/tolga.jpg" },
      { href: "/conseil", label: "Find my perfume", image: "/images/menu-conseil.jpg" },
    ],
    account: "My account",
    search: "Search",
    theme: { auto: "Auto", light: "Day", dark: "Night" },
    more: "Selections",
  },
}

export default function Navbar({ home = false }: { home?: boolean }) {
  const locale = useLocale()
  const c = COPY[locale] ?? COPY.fr
  const router = useRouter()
  const pathname = usePathname()
  const calm = useReducedMotion()
  const progress = useMotionValue(0)
  const [size, setSize] = useState({ W: 390, H: 844 })
  const [from, setFrom] = useState<Box>({ x: 183, y: 16, w: 16, h: 40 })
  const [open, setOpen] = useState(false)
  const [shown, setShown] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [theme, setTheme] = useState<ThemeChoice>("auto")
  const [extra, setExtra] = useState<{ label: string; href: string }[]>([])
  const leftRef = useRef<SVGPathElement | null>(null)
  usePopupClaim("menu", open)
  usePopupClaim("search", searchOpen)

  /* taille de l'écran */
  useEffect(() => {
    const read = () => setSize({ W: window.innerWidth, H: window.innerHeight })
    read()
    window.addEventListener("resize", read)
    return () => window.removeEventListener("resize", read)
  }, [])

  useEffect(() => setTheme(readTheme()), [])

  /* pages et collections créées dans l'admin : petits liens sous les blocs */
  useEffect(() => {
    Promise.all([
      fetch("/api/pages").then((r) => (r.ok ? r.json() : [])).catch(() => []),
      fetch("/api/collectionPages").then((r) => (r.ok ? r.json() : [])).catch(() => []),
    ]).then(([pages, cols]) => {
      const list = [
        ...(Array.isArray(pages) ? pages : []).map((p: any) => ({ label: String(p.title), href: `/${p.slug}` })),
        ...(Array.isArray(cols) ? cols : []).map((p: any) => ({ label: String(p.title), href: `/collections/${p.slug}` })),
      ].filter((l) => l.label && l.href)
      setExtra(list.slice(0, 8))
    })
  }, [])

  /* forme de la porte pour une progression donnée (0 = dans le logo, 1 = plein écran) */
  const big = useMemo(() => fullBox(size.W, size.H), [size.W, size.H])
  const shapeAt = useCallback(
    (p: number) => {
      const t = Math.max(0, Math.min(1.04, p))
      return doorPath({ x: mix(from.x, big.x, t), y: mix(from.y, big.y, t), w: mix(from.w, big.w, t), h: mix(from.h, big.h, t) })
    },
    [from, big]
  )
  // La forme est dessinée en SVG (un simple « d » mis à jour à chaque image) :
  // fonctionne pareil sur Safari (iPhone, iPad, Mac), Chrome, Firefox, Edge.
  const shapeRef = useRef<SVGPathElement | null>(null)
  const draw = useCallback((p: number) => shapeRef.current?.setAttribute("d", shapeAt(p)), [shapeAt])
  useMotionValueEvent(progress, "change", draw)
  useEffect(() => draw(progress.get()), [draw, progress, size])
  // le contenu du menu n'apparaît qu'une fois la porte presque grande ouverte
  const contentOpacity = useTransform(progress, [0.82, 1], [0, 1])
  const contentY = useTransform(progress, [0.82, 1], [14, 0])

  /** où est la porte de gauche à l'écran, en ce moment */
  const measure = useCallback(() => {
    const r = leftRef.current?.getBoundingClientRect()
    if (r && r.width > 0) setFrom({ x: r.left, y: r.top, w: r.width, h: r.height })
  }, [])

  const go = useCallback(
    (to: 0 | 1) => {
      measure()
      setOpen(to === 1)
      if (to === 1) setShown(true)
      const done = () => to === 0 && setShown(false)
      if (calm) animate(progress, to, { duration: 0.25, ease: "easeOut", onComplete: done })
      else animate(progress, to, { ...SPRING, onComplete: done })
    },
    [calm, progress, measure]
  )

  // le fond ne défile plus pendant que le menu est ouvert
  useMotionValueEvent(progress, "change", (p) => {
    document.documentElement.style.overflow = p > 0.02 ? "hidden" : ""
  })

  // changement de page : on arrive sur la page, porte fermée
  useEffect(() => {
    progress.stop()
    progress.set(0)
    setOpen(false)
    setShown(false)
    document.documentElement.style.overflow = ""
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && go(0)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, go])

  const pickTheme = (t: ThemeChoice) => {
    setTheme(t)
    applyTheme(t)
  }
  const pickLocale = (l: string) => {
    if (l === locale) return
    document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    router.refresh()
  }

  const ink = { color: "var(--arch)" }

  return (
    <>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <RowMemory />

      {home ? (
        /* ACCUEIL : le logo plein au centre ; on pousse la porte de gauche */
        <section className="relative flex h-[100svh] flex-col items-center justify-center px-6 text-foreground">
          <button
            type="button"
            onClick={() => go(1)}
            aria-label={c.open}
            aria-expanded={open}
            className="block w-[30vw] min-w-[92px] max-w-[132px] cursor-pointer touch-manipulation"
            style={{ ...ink, WebkitTapHighlightColor: "transparent" }}
          >
            <DoorMark leftRef={leftRef} className="pointer-events-none block h-auto w-full" leftHidden={shown} />
          </button>
          <div className="mt-10 w-[64vw] max-w-[300px]">
            <Wordmark className="block h-auto w-full" />
          </div>
          <button type="button" onClick={() => go(1)} className="door-hint absolute bottom-[max(2.5rem,env(safe-area-inset-bottom))] cursor-pointer text-[10px] uppercase tracking-[0.32em] text-foreground/55">
            {c.hint}
          </button>
          <style>{`
            @keyframes doorHint { 0%, 100% { opacity: .35 } 50% { opacity: .85 } }
            .door-hint { animation: doorHint 3.2s ease-in-out 1.2s infinite both; }
            @media (prefers-reduced-motion: reduce) { .door-hint { animation: none; opacity: .6 } }
          `}</style>
        </section>
      ) : (
        /* AUTRES PAGES : le petit logo plein en haut */
        <button
          type="button"
          onClick={() => go(1)}
          aria-label={c.open}
          aria-expanded={open}
          className="fixed left-1/2 top-3 z-[69] flex -translate-x-1/2 cursor-pointer touch-manipulation items-center justify-center p-2.5"
          style={{ ...ink, WebkitTapHighlightColor: "transparent" }}
        >
          <span className="block" style={{ width: SMALL_W }}>
            <DoorMark leftRef={leftRef} className="pointer-events-none block h-auto w-full" leftHidden={shown} />
          </span>
        </button>
      )}

      {/* La porte qui s'ouvre, et le menu dedans */}
      <div
        className="fixed inset-0 z-[70] overflow-hidden"
        style={{ color: "var(--arch-ink)", pointerEvents: open ? "auto" : "none", visibility: shown ? "visible" : "hidden" }}
        aria-hidden={!open}
      >
        <svg className="pointer-events-none absolute inset-0 h-full w-full" width={size.W} height={size.H} viewBox={`0 0 ${size.W} ${size.H}`} preserveAspectRatio="none" aria-hidden>
          <path ref={shapeRef} d={shapeAt(0)} style={{ fill: "var(--arch)" }} />
        </svg>
        <motion.nav aria-label="Menu" className="no-scrollbar relative h-full overflow-y-auto overscroll-contain px-5 pb-16 pt-6 sm:px-10" style={{ opacity: contentOpacity, y: contentY }}>
          <div className="mx-auto max-w-5xl">
            <div className="flex items-center justify-between">
              <span className="w-10" />
              <Link href="/" onClick={() => go(0)} className="block w-[150px]" aria-label="Songes parfumés">
                <Wordmark className="block h-auto w-full" />
              </Link>
              <button type="button" onClick={() => go(0)} aria-label={c.close} className="flex h-10 w-10 cursor-pointer items-center justify-center rounded-full" style={{ border: "1px solid color-mix(in srgb, var(--arch-ink) 30%, transparent)" }}>
                <X size={17} strokeWidth={1.4} />
              </button>
            </div>

            <ul className="mt-10 grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4">
              {c.items.map((it) => (
                <li key={it.href} className={it.wide ? "col-span-2 sm:col-span-3" : ""}>
                  <Link
                    href={it.href}
                    onClick={() => go(0)}
                    className={`group relative block overflow-hidden rounded-[26px] ${it.wide ? "aspect-[16/9] sm:aspect-[21/8]" : "aspect-[4/5]"}`}
                    style={{ background: "color-mix(in srgb, var(--arch-ink) 10%, transparent)" }}
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={it.image} alt="" className={`absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.03] ${it.image.includes("tolga") ? "object-[50%_20%]" : ""}`} />
                    {/* voile discret en fondu, seulement en bas : le titre se lit sans assombrir la photo */}
                    <span
                      aria-hidden
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-[62%]"
                      style={{ background: "linear-gradient(to top, rgba(22,20,15,0.62) 0%, rgba(22,20,15,0.32) 38%, rgba(22,20,15,0) 100%)" }}
                    />
                    <span className="absolute inset-x-4 bottom-4 text-[#f3ecdc]" style={{ textShadow: "0 1px 12px rgba(0,0,0,0.25)" }}>
                      <span className="font-serif-title block text-[19px] leading-tight sm:text-2xl">{it.label}</span>
                      {it.sub && <span className="mt-1 block text-[11px] uppercase tracking-[0.14em] opacity-80">{it.sub}</span>}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>

            {extra.length > 0 && (
              <div className="mt-8">
                <p className="text-[10px] uppercase tracking-[0.2em] opacity-60">{c.more}</p>
                <div className="mt-3 flex flex-wrap gap-2">
                  {extra.map((l) => (
                    <Link key={l.href} href={l.href} onClick={() => go(0)} className="rounded-full px-4 py-2 text-sm" style={{ border: "1px solid color-mix(in srgb, var(--arch-ink) 30%, transparent)" }}>
                      {l.label}
                    </Link>
                  ))}
                </div>
              </div>
            )}

            {/* compte, recherche, langue, jour / nuit */}
            <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-4 border-t pt-6 text-[12px] uppercase tracking-[0.14em]" style={{ borderColor: "color-mix(in srgb, var(--arch-ink) 20%, transparent)" }}>
              <Link href="/profile" onClick={() => go(0)} className="flex items-center gap-2">
                <UserRound size={15} strokeWidth={1.4} /> {c.account}
              </Link>
              <button
                type="button"
                onClick={() => {
                  go(0)
                  setTimeout(() => setSearchOpen(true), calm ? 0 : 350)
                }}
                className="flex cursor-pointer items-center gap-2 uppercase"
              >
                <Search size={15} strokeWidth={1.4} /> {c.search}
              </button>
              <div className="flex items-center gap-3">
                {locales.map((l) => (
                  <button key={l} type="button" onClick={() => pickLocale(l)} aria-pressed={l === locale} className={`cursor-pointer uppercase ${l === locale ? "underline underline-offset-4" : "opacity-55"}`}>
                    {l}
                  </button>
                ))}
              </div>
              <div className="flex items-center gap-1 rounded-full p-1" style={{ border: "1px solid color-mix(in srgb, var(--arch-ink) 25%, transparent)" }}>
                {(
                  [
                    ["light", Sun],
                    ["auto", SunMoon],
                    ["dark", Moon],
                  ] as const
                ).map(([id, Icon]) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => pickTheme(id)}
                    aria-pressed={theme === id}
                    aria-label={c.theme[id]}
                    title={c.theme[id]}
                    className="flex h-8 cursor-pointer items-center gap-1.5 rounded-full px-3 transition"
                    style={theme === id ? { background: "var(--arch-ink)", color: "var(--arch)" } : undefined}
                  >
                    <Icon size={14} strokeWidth={1.5} />
                    <span className="text-[10px]">{c.theme[id]}</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
        </motion.nav>
      </div>
    </>
  )
}
