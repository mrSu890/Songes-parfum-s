import type { Metadata } from "next"
import { notFound } from "next/navigation"
import { cache } from "react"
import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import ProductClient from "./ProductClient"
import ThemeToggle from "@/components/ThemeToggle"
import { GET as getProductRoute } from "@/app/api/products/[slug]/route"
import { internalRequest, readRoute } from "@/lib/serverData"
import { SITE, SITE_NAME } from "@/lib/seo"
import type { ProductType } from "@/types/product"

export const revalidate = 60

/* ====================================================================
   FICHE PARFUM (rendue côté serveur, pour Google et l'ouverture rapide)
   ==================================================================== */

const loadProduct = cache(async (slug: string) =>
  readRoute<ProductType & Record<string, any>>(() =>
    getProductRoute(internalRequest(`/api/products/${slug}`), { params: Promise.resolve({ slug }) })
  )
)

function clean(text: unknown, max: number) {
  const s = String(text ?? "").replace(/\s+/g, " ").trim()
  return s.length > max ? `${s.slice(0, max - 1)}…` : s
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const p = await loadProduct(slug)
  if (!p) return {}

  const name = String(p.name ?? SITE_NAME)
  const description = clean(p.evocation || p.description, 155) || SITE_NAME
  const image: string | undefined = p.product_images?.[0]?.url ?? undefined
  const title = `${name} — ${SITE_NAME}`
  const url = `${SITE}/product/${slug}`

  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: { title, description, url, siteName: SITE_NAME, type: "website", ...(image ? { images: [{ url: image, alt: name }] } : {}) },
    twitter: { card: image ? "summary_large_image" : "summary", title, description, ...(image ? { images: [image] } : {}) },
  }
}

function buildJsonLd(slug: string, p: Record<string, any>) {
  const url = `${SITE}/product/${slug}`
  const images: string[] = (p.product_images ?? []).map((i: any) => i?.url).filter(Boolean)
  const price = Number(p.price)
  return [
    {
      "@context": "https://schema.org",
      "@type": "Product",
      "@id": `${url}#product`,
      name: String(p.name ?? SITE_NAME),
      ...(p.description ? { description: clean(p.description, 500) } : {}),
      ...(images.length ? { image: images } : {}),
      sku: String(p.slug ?? slug),
      brand: { "@type": "Brand", name: String(p.brand || SITE_NAME) },
      url,
      ...(p.show_price && Number.isFinite(price)
        ? {
            offers: {
              "@type": "Offer",
              url,
              priceCurrency: "EUR",
              price: price.toFixed(2),
              availability: p.coming_soon ? "https://schema.org/PreOrder" : "https://schema.org/InStoreOnly",
              seller: { "@type": "Organization", name: SITE_NAME },
            },
          }
        : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: SITE_NAME, item: SITE },
        { "@type": "ListItem", position: 2, name: String(p.name ?? slug), item: url },
      ],
    },
  ]
}

export default async function ProductPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const product = await loadProduct(slug)
  if (!product) notFound()

  return (
    <>
      {buildJsonLd(slug, product).map((block, i) => (
        <script key={i} type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(block).replace(/</g, "\\u003c") }} />
      ))}
      <Navbar />
      <ProductClient key={slug} initialProduct={product} />
      <ThemeToggle />
      <Footer />
    </>
  )
}
