import Navbar from "@/components/Navbar"
import Footer from "@/components/Footer"
import { getLocale } from "next-intl/server"
import type { Metadata } from "next"
import { getHouses, getVisiblePerfumes } from "@/lib/catalog"
import PerfumesClient from "./PerfumesClient"

export const dynamic = "force-dynamic"

const T: Record<string, { title: string; desc: string }> = {
  fr: { title: "Nos parfums", desc: "Les parfums de niche à sentir chez Songes Parfumés, Place du Châtelain à Ixelles." },
  nl: { title: "Onze parfums", desc: "De nicheparfums om te ontdekken bij Songes Parfumés, Place du Châtelain in Elsene." },
  en: { title: "Our perfumes", desc: "The niche perfumes to discover at Songes Parfumés, Place du Châtelain in Ixelles." },
}

export async function generateMetadata(): Promise<Metadata> {
  const t = T[await getLocale()] ?? T.fr
  return { title: t.title, description: t.desc }
}

export default async function PerfumesPage({ searchParams }: { searchParams: Promise<{ maison?: string; famille?: string }> }) {
  const [sp, locale, perfumes] = await Promise.all([searchParams, getLocale(), getVisiblePerfumes()])
  const t = T[locale] ?? T.fr
  const houses = await getHouses(perfumes)
  return (
    <>
      <Navbar />
      <main className="min-h-[70vh] bg-background px-5 pb-28 pt-36 text-foreground sm:px-10 sm:pt-44">
        <h1 className="text-center text-[40px] leading-none sm:text-[64px]">{t.title}</h1>
        <PerfumesClient perfumes={perfumes} houses={houses} initialHouse={sp.maison ?? null} initialFamily={sp.famille ?? null} />
      </main>
      <Footer />
    </>
  )
}
