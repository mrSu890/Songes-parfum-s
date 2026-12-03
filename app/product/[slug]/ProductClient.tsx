"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { useParams, notFound } from "next/navigation"
import Link from "next/link"
import Image from "@/components/SafeImage"
import { useLocale } from "next-intl"
import { CalendarDays, Check, Heart, Share2 } from "lucide-react"
import type { ProductType } from "@/types/product"
import { displayPrice } from "@/types/product"
import Product from "@/components/Product"
import RecentlyViewed from "@/components/RecentlyViewed"
import HeroPlaceholder from "@/components/Product/HeroPlaceholder"
import HelpLink from "@/components/HelpLink"
import { fetchProductCached } from "@/lib/productCache"
import { rememberProduct } from "@/lib/recentlyViewed"
import { getFamilyCopy, isFamilyId } from "@/lib/olfactive"
import { loadWishlist, toggleWishlist, useIsLiked } from "@/lib/wishlistStore"
import { useRouter } from "next/navigation"
import "@/lib/useScrollRestore"

/* ====================================================================
   FICHE PARFUM (sans achat)
   Photos, famille olfactive, notes de tête / cœur / fond, ambiance,
   prix indicatif (si affiché), « bientôt en boutique »,
   boutons « Réserver un rendez-vous » et « Ajouter à ma liste à essayer ».
   ==================================================================== */

type Copy = {
  book: string
  addTry: string
  inTry: string
  soon: string
  soonLine: string
  indicative: string
  family: string
  top: string
  heart: string
  base: string
  pyramid: string
  mood: string
  about: string
  more: string
  recent: string
  share: string
  copied: string
  quiz: string
}

const COPY: Record<string, Copy> = {
  fr: {
    book: "Réserver un rendez-vous",
    addTry: "Ajouter à ma liste à essayer",
    inTry: "Dans ma liste à essayer",
    soon: "Bientôt en boutique",
    soonLine: "Ce parfum arrive bientôt. Ajoutez-le à votre liste pour le découvrir en premier.",
    indicative: "Prix indicatif en boutique",
    family: "Famille olfactive",
    top: "Notes de tête",
    heart: "Notes de cœur",
    base: "Notes de fond",
    pyramid: "Pyramide olfactive",
    mood: "Ambiance",
    about: "À propos",
    more: "Vous aimerez aussi",
    recent: "Récemment consultés",
    share: "Partager",
    copied: "Lien copié",
    quiz: "Pas sûr·e ? Faites le questionnaire",
  },
  nl: {
    book: "Afspraak maken",
    addTry: "Toevoegen aan mijn probeerlijst",
    inTry: "In mijn probeerlijst",
    soon: "Binnenkort in de winkel",
    soonLine: "Dit parfum komt binnenkort. Voeg het toe aan je lijst om het als eerste te ontdekken.",
    indicative: "Indicatieve prijs in de winkel",
    family: "Geurfamilie",
    top: "Topnoten",
    heart: "Hartnoten",
    base: "Basisnoten",
    pyramid: "Geurpiramide",
    mood: "Sfeer",
    about: "Over",
    more: "Je zult ook houden van",
    recent: "Onlangs bekeken",
    share: "Delen",
    copied: "Link gekopieerd",
    quiz: "Twijfel je? Doe de vragenlijst",
  },
  en: {
    book: "Book an appointment",
    addTry: "Add to my try list",
    inTry: "In my try list",
    soon: "Coming soon in store",
    soonLine: "This perfume is arriving soon. Add it to your list to be among the first to try it.",
    indicative: "Indicative in-store price",
    family: "Olfactive family",
    top: "Top notes",
    heart: "Heart notes",
    base: "Base notes",
    pyramid: "Olfactive pyramid",
    mood: "Mood",
    about: "About",
    more: "You may also like",
    recent: "Recently viewed",
    share: "Share",
    copied: "Link copied",
    quiz: "Not sure? Take the quiz",
  },
}

const notesOf = (v: unknown): string[] =>
  Array.isArray(v) ? v.map((x) => String(x).trim()).filter(Boolean) : []

export default function ProductClient({ initialProduct = null }: { initialProduct?: ProductType | null }) {
  const locale = useLocale()
  const c = COPY[locale] ?? COPY.fr
  const router = useRouter()
  const { slug } = useParams() as { slug: string }
  const [product, setProduct] = useState<ProductType | null>(initialProduct)
  const [loading, setLoading] = useState(!initialProduct)
  const [copied, setCopied] = useState(false)
  const galleryRef = useRef<HTMLDivElement | null>(null)
  const [galleryProgress, setGalleryProgress] = useState(0)
  const inList = useIsLiked(product?.id ?? 0)

  // photo touchée sur la carte : elle passe en premier, pour que l'image qui voyage y atterrisse
  const [heroUrl] = useState<string | null>(() => {
    try {
      const src = typeof window !== "undefined" ? (window as unknown as { __fysuHeroSrc?: string }).__fysuHeroSrc : null
      if (!src) return null
      const u = new URL(src, window.location.origin)
      const raw = u.pathname.startsWith("/_next/image") ? u.searchParams.get("url") : src
      return raw ? decodeURIComponent(raw) : null
    } catch {
      return null
    }
  })

  useEffect(() => {
    loadWishlist()
  }, [])

  useEffect(() => {
    if (!slug) return
    if (!initialProduct) {
      fetchProductCached(slug)
        .then(setProduct)
        .catch(() => setProduct(null))
        .finally(() => setLoading(false))
      return
    }
    fetchProductCached(slug)
      .then(setProduct)
      .catch(() => {})
  }, [slug, initialProduct])

  useEffect(() => {
    if (product) rememberProduct(product)
  }, [product])

  const images = useMemo(() => {
    const list = [...(product?.product_images ?? [])].sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0)).map((i) => i.url)
    if (heroUrl) {
      const i = list.indexOf(heroUrl)
      if (i > 0) list.unshift(...list.splice(i, 1))
    }
    return list.length ? list : ["/placeholder.png"]
  }, [product?.product_images, heroUrl])

  if (loading) return <HeroPlaceholder />
  if (!product) return notFound()

  const price = displayPrice(product, locale)
  const family = isFamilyId(product.olfactive_family) ? getFamilyCopy(product.olfactive_family, locale) : null
  const top = notesOf(product.top_notes)
  const heart = notesOf(product.heart_notes)
  const base = notesOf(product.base_notes)
  const hasPyramid = top.length + heart.length + base.length > 0
  const soon = !!product.coming_soon
  const suggestions = (product.product_suggestions ?? []).filter((p) => p && p.slug !== product.slug)
  const sub = [product.brand, [product.concentration, product.volume].filter(Boolean).join(" · ")].filter(Boolean)

  const onGalleryScroll = () => {
    const el = galleryRef.current
    if (!el) return
    const max = el.scrollWidth - el.clientWidth
    setGalleryProgress(max > 0 ? Math.max(0, Math.min(1, el.scrollLeft / max)) : 0)
  }

  const onToggleList = async () => {
    const r = await toggleWishlist(product.id)
    if (r === "auth") router.push(`/auth/signin?next=${encodeURIComponent(`/product/${product.slug}`)}`)
  }

  const onShare = async () => {
    const url = `${window.location.origin}/product/${product.slug}`
    try {
      if (navigator.share) {
        await navigator.share({ title: product.name, url })
        return
      }
    } catch {
      return
    }
    try {
      await navigator.clipboard.writeText(url)
      setCopied(true)
      setTimeout(() => setCopied(false), 1800)
    } catch {}
  }

  const label = "font-info text-[11px] uppercase tracking-[0.16em] opacity-60"

  return (
    <div className="min-h-screen bg-background">
      <div className="relative top-0 mx-auto max-w-6xl py-12 sm:mt-24">
        <div className="grid items-start gap-10 md:grid-cols-2 lg:gap-24">
          {/* Photos */}
          <div className="relative">
            <div
              ref={galleryRef}
              onScroll={onGalleryScroll}
              className="no-scrollbar flex snap-x snap-mandatory gap-2 overflow-x-auto px-[6%] sm:flex-col sm:gap-3 sm:overflow-visible sm:px-0"
            >
              {images.map((src, i) => (
                <div
                  key={src + i}
                  {...(i === 0 ? { "data-hero-target": "", "data-hero-pos": "top" } : {})}
                  className="relative aspect-[3/4] w-[88%] shrink-0 snap-center overflow-hidden bg-foreground/[0.06] sm:w-full"
                >
                  <Image
                    src={src}
                    alt={i === 0 ? product.name : `${product.name} ${i + 1}`}
                    fill
                    priority={i === 0}
                    className="object-cover object-top"
                    sizes="(max-width: 768px) 88vw, 50vw"
                  />
                </div>
              ))}
            </div>
            {images.length > 1 && (
              <div className="mx-auto mt-3 h-[2px] w-24 overflow-hidden rounded-full bg-foreground/10 sm:hidden">
                <div className="h-full bg-foreground/60" style={{ width: `${Math.max(1 / images.length, galleryProgress) * 100}%` }} />
              </div>
            )}
          </div>

          {/* Infos */}
          <div className="w-11/12 mx-auto md:sticky md:top-28 md:w-full">
            {sub.length > 0 && <p className={label}>{sub.join(" — ")}</p>}
            <h1 className="mt-2 text-2xl font-semibold uppercase tracking-wide">{product.name}</h1>
            {product.evocation && <p className="mt-2 text-sm italic opacity-70">{product.evocation}</p>}

            {soon && (
              <div className="mt-5 rounded-2xl border border-foreground/15 px-4 py-3">
                <p className="text-[11px] font-medium uppercase tracking-[0.16em]">{c.soon}</p>
                <p className="mt-1 text-sm opacity-70">{c.soonLine}</p>
              </div>
            )}

            {price && (
              <p className="mt-5 flex items-baseline gap-3">
                <span className="font-info text-lg">{price}</span>
                <span className="text-[11px] opacity-50">{c.indicative}</span>
              </p>
            )}

            {/* Actions */}
            <div className="mt-6 flex flex-col gap-2.5">
              {!soon && (
                <Link
                  href={`/rendez-vous?parfum=${encodeURIComponent(product.slug)}`}
                  className="flex h-12 items-center justify-center gap-2 rounded-full bg-foreground text-sm font-medium text-background transition active:scale-[0.98]"
                >
                  <CalendarDays size={17} strokeWidth={1.75} />
                  {c.book}
                </Link>
              )}
              <button
                type="button"
                onClick={onToggleList}
                aria-pressed={inList}
                className="flex h-12 cursor-pointer items-center justify-center gap-2 rounded-full border border-foreground/25 text-sm font-medium transition active:scale-[0.98]"
              >
                {inList ? <Check size={17} strokeWidth={1.75} /> : <Heart size={17} strokeWidth={1.75} />}
                {inList ? c.inTry : c.addTry}
              </button>
              <div className="mt-1 flex items-center justify-between text-xs">
                <Link href="/conseil" className="underline underline-offset-4 opacity-70">
                  {c.quiz}
                </Link>
                <button type="button" onClick={onShare} className="flex cursor-pointer items-center gap-1.5 opacity-70">
                  <Share2 size={14} />
                  {copied ? c.copied : c.share}
                </button>
              </div>
            </div>

            {/* Famille */}
            {family && (
              <section className="mt-10">
                <p className={label}>{c.family}</p>
                <p className="mt-2 text-base font-medium">{family.name}</p>
                <p className="mt-1 text-sm opacity-70">{family.line}</p>
              </section>
            )}

            {/* Pyramide */}
            {hasPyramid && (
              <section className="mt-10">
                <p className={label}>{c.pyramid}</p>
                <dl className="mt-3 divide-y divide-foreground/10 border-y border-foreground/10">
                  {[
                    { k: c.top, v: top },
                    { k: c.heart, v: heart },
                    { k: c.base, v: base },
                  ]
                    .filter((r) => r.v.length > 0)
                    .map((r) => (
                      <div key={r.k} className="grid grid-cols-[7.5rem_1fr] gap-3 py-3 text-sm">
                        <dt className="opacity-60">{r.k}</dt>
                        <dd>{r.v.join(", ")}</dd>
                      </div>
                    ))}
                </dl>
              </section>
            )}

            {/* Ambiance */}
            {product.mood && (
              <section className="mt-10">
                <p className={label}>{c.mood}</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed">{product.mood}</p>
              </section>
            )}

            {/* Description */}
            {product.description && (
              <section className="mt-10">
                <p className={label}>{c.about}</p>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed opacity-90">{product.description}</p>
              </section>
            )}

            <div className="mt-10">
              <HelpLink />
            </div>
          </div>
        </div>

        {/* Suggestions */}
        {suggestions.length > 0 && (
          <section className="mt-20">
            <h2 className="w-11/12 mx-auto mb-5 text-[11px] uppercase tracking-[0.2em] opacity-60">{c.more}</h2>
            <div className="no-scrollbar mx-auto flex w-11/12 gap-4 overflow-x-auto">
              {suggestions.map((p) => (
                <div key={p.id} className="w-[62%] shrink-0 sm:w-[30%] lg:w-[23%]">
                  <Product product={p} showArrows />
                </div>
              ))}
            </div>
          </section>
        )}

        <section className="mt-16">
          <h2 className="w-11/12 mx-auto mb-5 text-[11px] uppercase tracking-[0.2em] opacity-60">{c.recent}</h2>
          <RecentlyViewed excludeSlug={product.slug} bare />
        </section>
      </div>
    </div>
  )
}
