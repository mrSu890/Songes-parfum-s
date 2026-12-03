import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import Link from "next/link"
import { notFound } from "next/navigation"
import { getLocale } from "next-intl/server"
import type { Metadata } from "next"
import Product from "@/components/Product"
import { getHouse, getVisiblePerfumes } from "@/lib/catalog"
import { belongsTo } from "@/lib/houses"

export const dynamic = "force-dynamic"

const T: Record<string, Record<string, string>> = {
  fr: { back: "Toutes les maisons", founded: "Création", from: "Origine", by: "Fondée par", site: "Site de la maison", perfumes: "Ses parfums chez nous", none: "Ses parfums sont à découvrir en boutique, Place du Châtelain.", book: "Réserver une expérience" },
  nl: { back: "Alle huizen", founded: "Opgericht", from: "Herkomst", by: "Opgericht door", site: "Website van het huis", perfumes: "Zijn parfums bij ons", none: "Zijn parfums ontdek je in de winkel, Place du Châtelain.", book: "Een ervaring reserveren" },
  en: { back: "All houses", founded: "Founded", from: "Origin", by: "Founded by", site: "House website", perfumes: "Its perfumes with us", none: "Its perfumes are waiting for you in store, Place du Châtelain.", book: "Book an experience" },
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const house = await getHouse((await params).slug)
  if (!house) return {}
  return { title: house.name, description: house.description?.slice(0, 160) ?? undefined }
}

export default async function HousePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const [locale, house, perfumes] = await Promise.all([getLocale(), getHouse(slug), getVisiblePerfumes()])
  if (!house) notFound()
  const t = T[locale] ?? T.fr
  const mine = perfumes.filter((p) => belongsTo(p.brand, house))
  const facts = [
    [t.from, [house.city, house.country].filter(Boolean).join(", ")],
    [t.founded, house.founded],
    [t.by, house.founders],
  ].filter(([, v]) => v) as [string, string][]

  return (
    <>
      <Navbar />
      <main className="bg-background pb-28 pt-28 text-foreground sm:pt-36">
        <div className="mx-auto max-w-3xl px-6">
          <Link href="/maisons" className="text-[11px] uppercase tracking-[0.18em] text-foreground/55">← {t.back}</Link>

          <div className="mt-10 flex flex-col items-center text-center">
            {house.logo_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={house.logo_url} alt="" className="mb-8 h-16 w-auto max-w-[220px] object-contain" />
            )}
            <h1 className="text-[40px] leading-[1.05] sm:text-[60px]">{house.name}</h1>
          </div>

          {house.image_url && (
            <div className="mx-auto mt-12 aspect-[3/4] w-[70%] max-w-[340px] overflow-hidden" style={{ borderRadius: "999px 999px 18px 18px" }}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={house.image_url} alt={house.name} className="h-full w-full object-cover" />
            </div>
          )}

          {house.description && (
            <div className="mx-auto mt-12 max-w-xl space-y-5 text-[15px] leading-[1.8]">
              {house.description.split(/\n{2,}/).map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>
          )}

          {facts.length > 0 && (
            <dl className="mx-auto mt-12 grid max-w-xl gap-4 border-t border-foreground/20 pt-8 sm:grid-cols-3">
              {facts.map(([k, v]) => (
                <div key={k}>
                  <dt className="text-[10px] uppercase tracking-[0.18em] text-foreground/55">{k}</dt>
                  <dd className="mt-1 text-sm">{v}</dd>
                </div>
              ))}
            </dl>
          )}
          {house.website && (
            <p className="mx-auto mt-6 max-w-xl text-sm">
              <a href={house.website} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4">{t.site} ↗</a>
            </p>
          )}
        </div>

        <section className="mx-auto mt-20 max-w-6xl px-5 sm:px-10">
          <h2 className="text-center text-[28px] sm:text-[40px]">{t.perfumes}</h2>
          {mine.length === 0 ? (
            <div className="mx-auto mt-8 max-w-md text-center text-sm text-foreground/70">
              <p>{t.none}</p>
              <Link href="/rendez-vous" className="mt-8 inline-flex h-12 items-center rounded-full bg-foreground px-8 text-background">{t.book}</Link>
            </div>
          ) : (
            <div className="mt-10 grid grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
              {mine.map((p) => (
                <Product key={p.id} product={p} />
              ))}
            </div>
          )}
        </section>
      </main>
      <Footer />
    </>
  )
}
