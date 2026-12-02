"use client"

import { useCallback, useEffect, useMemo, useRef, useState } from "react"
import Link from "next/link"
import { usePathname, useRouter } from "next/navigation"
import { animate, motion, useMotionValue, useMotionValueEvent, useReducedMotion, useTransform, type MotionValue } from "framer-motion"
import { useLocale } from "next-intl"
import { Moon, Search, Sun, SunMoon, UserRound } from "lucide-react"
import Logo from "@/components/Brand/Logo"
import SearchOverlay from "./SearchOverlay"
import RowMemory from "./RowMemory"
import { usePopupClaim } from "@/lib/popups"
import { applyTheme, readTheme, type ThemeChoice } from "@/lib/theme"
import { locales } from "@/i18n/routing"

/* ====================================================================
   MENU EN ARC OUTREPASSÉ
   - en haut de l'écran : un petit arc outrepassé (« fer à cheval ») de couleur
     contrastée, avec trois traits au milieu
   - un toucher sur l'arc, ou le tirer vers le bas : l'arc grandit jusqu'à
     recouvrir tout l'écran, et le menu apparaît (blocs-images arrondis)
   La forme est recalculée à chaque image : le mouvement reste fluide du début à la fin.
   Réglages : SMALL (taille de l'arc fermé), ANGLE (ouverture du fer à cheval), SPRING.
   ==================================================================== */

const SMALL = { w: 62, h: 78, top: 12 }
const ANGLE = 0.36 // radians : plus grand = arc plus « outrepassé »
const SPRING = { type: "spring" as const, stiffness: 120, damping: 22, mass: 1 }

type Box = { cx: number; top: number; w: number; h: number }

/** Contour d'un arc outrepassé : demi-cercle prolongé sous son centre, puis deux montants droits */
function archPath({ cx, top, w, h }: Box) {
  const r = w / 2
  const cy = top + r
  const xs = r * Math.cos(ANGLE)
  const ys = cy + r * Math.sin(ANGLE)
  const bottom = Math.max(top + h, ys)
  const f = (n: number) => n.toFixed(2)
  return `M${f(cx - xs)} ${f(bottom)} L${f(cx - xs)} ${f(ys)} A${f(r)} ${f(r)} 0 1 1 ${f(cx + xs)} ${f(ys)} L${f(cx + xs)} ${f(bottom)} Z`
}

/** L'arc assez grand pour couvrir tout l'écran (coins du haut compris) */
function fullBox(W: number, H: number): Box {
  const r = (W / 2 + 6) / Math.cos(ANGLE)
  const cy = Math.sqrt(r * r - (W / 2) * (W / 2)) - 6
  const top = cy - r
  return { cx: W / 2, top, w: 2 * r, h: H + 20 - top }
}

const mix = (a: number, b: number, t: number) => a + (b - a) * t

/* ---------- textes du menu ---------- */

type Item = { href: string; label: string; sub?: string; image: string; wide?: boolean }

const COPY: Record<string, {
  open: string
  close: string
  items: Item[]
  account: string
  search: string
  theme: Record<ThemeChoice, string>
  more: string
}> = {
  fr: {
    open: "Ouvrir le menu",
    close: "Fermer le menu",
    items: [
      { href: "/rendez-vous", label: "Réserver une expérience", sub: "Conseil, découverte, atelier", image: "/images/niche-1.jpg", wide: true },
      { href: "/parfums", label: "Nos parfums", image: "/images/flacons-1.jpg" },
      { href: "/maisons", label: "Nos maisons", image: "/images/niche-2.jpg" },
      { href: "/about", label: "Notre histoire", image: "/images/boutique-1.jpg" },
      { href: "/conseil", label: "Trouver mon parfum", image: "/images/etagere-1.jpg" },
    ],
    account: "Mon compte",
    search: "Rechercher",
    theme: { auto: "Auto", light: "Jour", dark: "Nuit" },
    more: "Sélections",
  },
  nl: {
    open: "Menu openen",
    close: "Menu sluiten",
    items: [
      { href: "/rendez-vous", label: "Een ervaring reserveren", sub: "Advies, ontdekking, workshop", image: "/images/niche-1.jpg", wide: true },
      { href: "/parfums", label: "Onze parfums", image: "/images/flacons-1.jpg" },
      { href: "/maisons", label: "Onze huizen", image: "/images/niche-2.jpg" },
      { href: "/about", label: "Ons verhaal", image: "/images/boutique-1.jpg" },
      { href: "/conseil", label: "Mijn parfum vinden", image: "/images/etagere-1.jpg" },
    ],
    account: "Mijn account",
    search: "Zoeken",
    theme: { auto: "Auto", light: "Dag", dark: "Nacht" },
    more: "Selecties",
  },
  en: {
    open: "Open the menu",
    close: "Close the menu",
    items: [
      { href: "/rendez-vous", label: "Book an experience", sub: "Advice, discovery, workshop", image: "/images/niche-1.jpg", wide: true },
      { href: "/parfums", label: "Our perfumes", image: "/images/flacons-1.jpg" },
      { href: "/maisons", label: "Our houses", image: "/images/niche-2.jpg" },
      { href: "/about", label: "Our story", image: "/images/boutique-1.jpg" },
      { href: "/conseil", label: "Find my perfume", image: "/images/etagere-1.jpg" },
    ],
    account: "My account",
    search: "Search",
    theme: { auto: "Auto", light: "Day", dark: "Night" },
    more: "Selections",
  },
}

/* ---------- trois traits qui deviennent une croix ---------- */

function Bars({ progress }: { progress: MotionValue<number> }) {
  const t = useTransform(progress, [0.35, 0.85], [0, 1], { clamp: true })
  const rotA = useTransform(t, [0, 1], [0, 45])
  const rotB = useTransform(t, [0, 1], [0, -45])
  const yA = useTransform(t, [0, 1], [-6, 0])
  const yB = useTransform(t, [0, 1], [6, 0])
  const mid = useTransform(t, [0, 0.5], [1, 0])
  const line = "absolute left-0 top-1/2 block h-[1.25px] w-full rounded-full bg-current"
  return (
    <span className="relative block h-[16px] w-[20px]" aria-hidden="true">
      <motion.span className={line} style={{ y: yA, rotate: rotA }} />
      <motion.span className={line} style={{ opacity: mid }} />
      <motion.span className={line} style={{ y: yB, rotate: rotB }} />
    </span>
  )
}

export default function Navbar() {
  const locale = useLocale()
  const c = COPY[locale] ?? COPY.fr
  const router = useRouter()
  const pathname = usePathname()
  const calm = useReducedMotion()
  const progress = useMotionValue(0)
  const [size, setSize] = useState({ W: 390, H: 844 })
  const [open, setOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [theme, setTheme] = useState<ThemeChoice>("auto")
  const [extra, setExtra] = useState<{ label: string; href: string }[]>([])
  const drag = useRef<{ y: number; moved: boolean; start: number } | null>(null)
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

  /* forme de l'arc pour une progression donnée (0 = fermé, 1 = plein écran) */
  const small = useMemo<Box>(() => ({ cx: size.W / 2, top: SMALL.top, w: SMALL.w, h: SMALL.h }), [size.W])
  const big = useMemo(() => fullBox(size.W, size.H), [size.W, size.H])
  const clip = useTransform(progress, (p) => {
    const t = Math.max(0, Math.min(1, p))
    return `path('${archPath({ cx: mix(small.cx, big.cx, t), top: mix(small.top, big.top, t), w: mix(small.w, big.w, t), h: mix(small.h, big.h, t) })}')`
  })
  const contentOpacity = useTransform(progress, [0.55, 0.95], [0, 1])
  const contentY = useTransform(progress, [0.55, 1], [24, 0])

  const go = useCallback(
    (to: 0 | 1) => {
      setOpen(to === 1)
      if (calm) progress.set(to)
      else animate(progress, to, SPRING)
    },
    [calm, progress]
  )

  // le fond ne défile plus pendant que le menu est ouvert
  useMotionValueEvent(progress, "change", (p) => {
    document.documentElement.style.overflow = p > 0.02 ? "hidden" : ""
  })

  // changement de page : le menu se referme
  useEffect(() => {
    if (progress.get() > 0) go(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pathname])

  useEffect(() => {
    if (!open) return
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && go(0)
    window.addEventListener("keydown", onKey)
    return () => window.removeEventListener("keydown", onKey)
  }, [open, go])

  /* toucher / tirer l'arc */
  const onDown = (e: React.PointerEvent) => {
    drag.current = { y: e.clientY, moved: false, start: progress.get() }
    ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
  }
  const onMove = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const dy = e.clientY - d.y
    if (Math.abs(dy) > 6) d.moved = true
    if (!d.moved || open) return
    progress.stop()
    progress.set(Math.max(0, Math.min(1, d.start + dy / (size.H * 0.55))))
  }
  const onUp = () => {
    const d = drag.current
    drag.current = null
    if (!d) return
    if (open) return go(0)
    if (!d.moved) return go(1)
    go(progress.get() > 0.22 ? 1 : 0)
  }

  const pickTheme = (t: ThemeChoice) => {
    setTheme(t)
    applyTheme(t)
  }
  const pickLocale = (l: string) => {
    if (l === locale) return
    document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    router.refresh()
  }

  const handleTop = SMALL.top + SMALL.h * 0.55

  return (
    <>
      <SearchOverlay open={searchOpen} onClose={() => setSearchOpen(false)} />
      <RowMemory />

      {/* L'arc et le menu (le menu est dans l'arc : il apparaît quand l'arc recouvre l'écran) */}
      <motion.div
        className="arch-menu fixed inset-0 z-[70] overflow-hidden"
        style={{ clipPath: clip, WebkitClipPath: clip, background: "var(--arch)", color: "var(--arch-ink)", pointerEvents: open ? "auto" : "none" }}
        aria-hidden={!open}
      >
        <motion.nav
          aria-label="Menu"
          className="no-scrollbar h-full overflow-y-auto px-5 pb-16 sm:px-10"
          style={{ opacity: contentOpacity, y: contentY, paddingTop: SMALL.top + SMALL.h + 24 }}
        >
          <div className="mx-auto max-w-5xl">
            <Link href="/" onClick={() => go(0)} className="mx-auto block w-fit">
              <Logo size={1.05} />
            </Link>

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
                    <img src={it.image} alt="" className="absolute inset-0 h-full w-full object-cover transition duration-700 group-hover:scale-[1.03]" />
                    <span className="absolute inset-0 bg-gradient-to-t from-black/55 via-black/10 to-transparent" />
                    <span className="absolute inset-x-4 bottom-4 text-[#f3ecdc]">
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
      </motion.div>

      {/* poignée : les trois traits, au milieu de l'arc (toucher ou tirer vers le bas) */}
      <button
        type="button"
        aria-label={open ? c.close : c.open}
        aria-expanded={open}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerCancel={() => {
          drag.current = null
          go(open ? 1 : 0)
        }}
        className="fixed left-1/2 z-[71] flex -translate-x-1/2 -translate-y-1/2 cursor-pointer touch-none select-none items-center justify-center"
        style={{ top: handleTop, width: SMALL.w, height: SMALL.h, color: "var(--arch-ink)", WebkitTapHighlightColor: "transparent" }}
      >
        <Bars progress={progress} />
      </button>
    </>
  )
}
