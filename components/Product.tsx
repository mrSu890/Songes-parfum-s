"use client"

import { useState, useEffect, useRef } from "react"
import WishlistHeart from "@/components/WishlistHeart"
import Image from "@/components/SafeImage"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { prefetchProduct } from "@/lib/productCache"
import "@/lib/useScrollRestore"
import { ChevronLeft, ChevronRight } from "lucide-react"
import { ProductType, displayPrice } from "@/types/product"
import { useLocale } from "next-intl"
import { familyName } from "@/lib/olfactive"

/* ====================================================================
   CARTE PARFUM
   - un toucher sur l'image ouvre la fiche du parfum
   - dans une RANGÉE qui défile (showArrows) : les photos se changent avec les petites flèches
   - dans une grille : on glisse le doigt sur l'image
   - le cœur ajoute le parfum à la liste « à essayer » du client
   ==================================================================== */

const SOON: Record<string, string> = { fr: "Bientôt en boutique", nl: "Binnenkort in de winkel", en: "Coming soon in store" }
const TRY: Record<string, string> = { fr: "Ajouter à ma liste à essayer", nl: "Toevoegen aan mijn probeerlijst", en: "Add to my try list" }

const Product = ({
  product,
  showArrows = false,
  reveal = false,
}: {
  product: ProductType
  showArrows?: boolean
  // true : nom et infos n'apparaissent qu'au toucher (accueil, « récemment vus »)
  reveal?: boolean
  // anciens réglages, plus utilisés (gardés pour ne rien casser)
  scrollRef?: React.RefObject<HTMLDivElement | null>
  isFirst?: boolean
  forceWho?: "men" | "women" | null
}) => {
  const locale = useLocale()
  const router = useRouter()
  const [infoRevealed, setInfoRevealed] = useState(false)
  const hideInfoTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  const [currentIndex, setCurrentIndex] = useState(0)
  const cardRef = useRef<HTMLDivElement | null>(null)
  const boxRef = useRef<HTMLDivElement | null>(null)
  const trackRef = useRef<HTMLDivElement | null>(null)

  const href = `/product/${product.slug}`
  const soon = !!product.coming_soon
  const price = displayPrice(product, locale)
  const family = familyName(product.olfactive_family, locale)
  const sub = [product.brand, family].filter(Boolean).join(" · ")

  const images = [...(product.product_images ?? [])]
    .sort((a, b) => (a.display_order ?? 0) - (b.display_order ?? 0))
    .map((i) => i.url)
  if (images.length === 0) images.push("/placeholder.png")

  // la carte est restée un instant à l'écran : on prépare déjà sa fiche
  useEffect(() => {
    const el = cardRef.current
    if (!el || typeof IntersectionObserver === "undefined") return
    let timer: ReturnType<typeof setTimeout> | null = null
    const io = new IntersectionObserver(
      ([entry]) => {
        if (timer) clearTimeout(timer)
        timer = null
        if (!entry.isIntersecting) return
        timer = setTimeout(() => {
          prefetchProduct(product.slug)
          try {
            router.prefetch(href)
          } catch {}
        }, 400)
      },
      { threshold: 0.6 }
    )
    io.observe(el)
    return () => {
      if (timer) clearTimeout(timer)
      io.disconnect()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [product.slug])

  useEffect(() => {
    return () => {
      if (hideInfoTimeoutRef.current) clearTimeout(hideInfoTimeoutRef.current)
    }
  }, [])

  const onTrackScroll = () => {
    const el = trackRef.current
    if (!el || !el.clientWidth) return
    const i = Math.round(el.scrollLeft / el.clientWidth)
    setCurrentIndex((c) => (c === i ? c : i))
  }

  const goToProduct = () => {
    // l'image de la carte est « transportée » jusqu'à la fiche (voir components/ProductHero.tsx)
    try {
      const hero = (window as unknown as { __fysuHero?: (el: HTMLElement | null, p: string, src: string | null) => boolean }).__fysuHero
      const imgs = boxRef.current?.querySelectorAll("img[data-base]")
      const shown = imgs?.[currentIndex] as HTMLImageElement | undefined
      if (hero && shown?.currentSrc && hero(boxRef.current, href, shown.currentSrc)) return
    } catch {}
    const handled = (window as unknown as { __fysuNavigate?: (p: string) => boolean }).__fysuNavigate?.(href)
    if (!handled) router.push(href)
  }

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    prefetchProduct(product.slug)
    if (e.pointerType === "touch" || e.pointerType === "pen") {
      if (hideInfoTimeoutRef.current) clearTimeout(hideInfoTimeoutRef.current)
      hideInfoTimeoutRef.current = null
      setInfoRevealed(true)
    }
  }

  const handlePointerEnd = () => {
    if (hideInfoTimeoutRef.current) clearTimeout(hideInfoTimeoutRef.current)
    hideInfoTimeoutRef.current = setTimeout(() => {
      setInfoRevealed(false)
      hideInfoTimeoutRef.current = null
    }, 2500)
  }

  const step = (dir: 1 | -1) => (e: React.MouseEvent | React.PointerEvent) => {
    e.stopPropagation()
    e.preventDefault()
    setCurrentIndex((i) => Math.min(images.length - 1, Math.max(0, i + dir)))
  }

  const arrowClass = "group/arrow absolute bottom-14 top-14 z-10 flex w-16 items-center"

  return (
    <div ref={cardRef} className="relative w-full group" onPointerEnter={() => prefetchProduct(product.slug)} data-href={href}>
      <WishlistHeart
        productId={product.id}
        label={TRY[locale] ?? TRY.fr}
        className="absolute top-2 right-2 z-10 text-neutral-900 hover:bg-gray-200"
      />

      <div
        ref={boxRef}
        data-card-box=""
        className="relative mb-4 aspect-[3/4] w-full cursor-pointer overflow-hidden bg-neutral-100"
        onClick={goToProduct}
        onPointerDown={handlePointerDown}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
      >
        {soon && (
          <span className="pointer-events-none absolute bottom-3 left-3 z-10 rounded-full bg-white/90 px-2.5 py-1 text-[10px] font-medium uppercase tracking-wide text-black">
            {SOON[locale] ?? SOON.fr}
          </span>
        )}

        <div
          ref={showArrows ? undefined : trackRef}
          onScroll={showArrows ? undefined : onTrackScroll}
          className={showArrows ? "flex h-full w-full" : "no-scrollbar flex h-full w-full snap-x snap-mandatory overflow-x-auto overscroll-x-contain"}
          style={
            showArrows
              ? { transform: `translateX(-${currentIndex * 100}%)`, transition: "transform 0.4s cubic-bezier(0.22, 1, 0.36, 1)" }
              : undefined
          }
        >
          {images.map((src, index) => (
            <div key={index} className={`relative h-full w-full flex-shrink-0 ${showArrows ? "" : "snap-start snap-always"}`}>
              <Image
                src={src}
                alt={index === 0 ? product.name : `${product.name} ${index + 1}`}
                fill
                draggable={false}
                data-base
                className="object-cover"
                sizes="(max-width: 768px) 90vw, 350px"
              />
            </div>
          ))}
        </div>

        {showArrows && images.length > 1 && currentIndex > 0 && (
          <button type="button" aria-label="Previous image" className={`${arrowClass} left-0 justify-start pl-2`} onClick={step(-1)} onPointerDown={(e) => e.stopPropagation()}>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/15 text-white/80 backdrop-blur-sm transition group-hover/arrow:bg-black/30 group-active/arrow:scale-90">
              <ChevronLeft size={14} />
            </span>
          </button>
        )}
        {showArrows && images.length > 1 && currentIndex < images.length - 1 && (
          <button type="button" aria-label="Next image" className={`${arrowClass} right-0 justify-end pr-2`} onClick={step(1)} onPointerDown={(e) => e.stopPropagation()}>
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-black/15 text-white/80 backdrop-blur-sm transition group-hover/arrow:bg-black/30 group-active/arrow:scale-90">
              <ChevronRight size={14} />
            </span>
          </button>
        )}
      </div>

      <div
        className={`mx-2 transition-all duration-300 ease-out ${
          reveal
            ? infoRevealed
              ? "translate-y-0 opacity-100"
              : "translate-y-1 opacity-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:translate-y-0 group-focus-within:opacity-100"
            : ""
        }`}
      >
        <Link href={href} className="flex w-full items-baseline justify-between gap-3">
          <p className="truncate text-xs uppercase tracking-wide">{product.name}</p>
          {price && <p className="font-info whitespace-nowrap text-xs">{price}</p>}
        </Link>
        {sub && <p className="mt-0.5 truncate text-[11px] text-foreground/60">{sub}</p>}
      </div>
    </div>
  )
}

export default Product
