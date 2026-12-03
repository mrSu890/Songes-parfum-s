import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import Link from "next/link"
import { getLocale } from "next-intl/server"
import type { Metadata } from "next"
import { getHouses, getVisiblePerfumes } from "@/lib/catalog"

export const dynamic = "force-dynamic"

const T: Record<string, Record<string, string>> = {
  fr: { title: "Nos maisons", intro: "Des maisons indépendantes qui osent davantage, qui prennent le temps, et travaillent des matières qu'on ne croise nulle part ailleurs.", empty: "Les maisons arrivent bientôt sur le site.", n: "parfums", one: "parfum", none: "À découvrir en boutique" },
  nl: { title: "Onze huizen", intro: "Onafhankelijke huizen die meer durven, de tijd nemen en werken met grondstoffen die je nergens anders tegenkomt.", empty: "De huizen verschijnen binnenkort op de site.", n: "parfums", one: "parfum", none: "Te ontdekken in de winkel" },
  en: { title: "Our houses", intro: "Independent houses that dare more, take their time, and work with materials you won't find anywhere else.", empty: "Houses are coming to the site soon.", n: "perfumes", one: "perfume", none: "To discover in store" },
}

export async function generateMetadata(): Promise<Metadata> {
  const t = T[await getLocale()] ?? T.fr
  return { title: t.title, description: t.intro }
}

const arch = { borderRadius: "999px 999px 16px 16px" }

export default async function HousesPage() {
  const [locale, perfumes] = await Promise.all([getLocale(), getVisiblePerfumes()])
  const t = T[locale] ?? T.fr
  const houses = await getHouses(perfumes)
  return (
    <>
      <Navbar />
      <main className="min-h-[70vh] bg-background px-5 pb-28 pt-28 text-foreground sm:px-10 sm:pt-36">
        <h1 className="text-center text-[40px] leading-none sm:text-[64px]">{t.title}</h1>
        <p className="mx-auto mt-6 max-w-md text-center text-sm leading-relaxed text-foreground/70">{t.intro}</p>
        {houses.length === 0 ? (
          <p className="mt-16 text-center text-sm text-foreground/60">{t.empty}</p>
        ) : (
          <ul className="mx-auto mt-14 grid max-w-5xl grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
            {houses.map((h) => (
              <li key={h.slug}>
                <Link href={`/maisons/${h.slug}`} className="group block">
                  <div className="relative aspect-[3/4] overflow-hidden bg-[var(--surface)]" style={arch}>
                    {h.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={h.image} alt={h.name} className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-[1.03]" />
                    ) : h.logo ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={h.logo} alt={h.name} className="absolute inset-0 m-auto h-1/3 w-2/3 object-contain opacity-80" />
                    ) : (
                      <span className="font-serif-title absolute inset-0 flex items-center justify-center px-4 text-center text-[22px] leading-tight text-foreground/70">{h.name}</span>
                    )}
                  </div>
                  <p className="font-serif-title mt-4 text-center text-[19px] leading-tight">{h.name}</p>
                  <p className="mt-1 text-center text-[10px] uppercase tracking-[0.15em] text-foreground/55">
                    {[h.country, h.count ? `${h.count} ${h.count > 1 ? t.n : t.one}` : t.none].filter(Boolean).join(" · ")}
                  </p>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </main>
      <Footer />
    </>
  )
}
