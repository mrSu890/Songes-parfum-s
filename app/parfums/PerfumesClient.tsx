"use client"

import { useMemo, useState } from "react"
import Link from "next/link"
import { useLocale } from "next-intl"
import Product from "@/components/Product"
import { FAMILY_ORDER, familyName } from "@/lib/olfactive"
import { belongsTo } from "@/lib/houses"
import type { House } from "@/lib/catalog"

const T: Record<string, Record<string, string>> = {
  fr: { all: "Tout", houses: "Toutes les maisons", empty: "Les parfums arrivent bientôt sur le site. En attendant, venez les sentir en boutique.", book: "Réserver une expérience", count: "parfums" },
  nl: { all: "Alles", houses: "Alle huizen", empty: "De parfums verschijnen binnenkort op de site. Kom ze intussen ruiken in de winkel.", book: "Een ervaring reserveren", count: "parfums" },
  en: { all: "All", houses: "All houses", empty: "Perfumes are coming to the site soon. Meanwhile, come and smell them in store.", book: "Book an experience", count: "perfumes" },
}

export default function PerfumesClient({ perfumes, houses, initialHouse, initialFamily }: { perfumes: any[]; houses: House[]; initialHouse: string | null; initialFamily: string | null }) {
  const locale = useLocale()
  const t = T[locale] ?? T.fr
  const [house, setHouse] = useState<string | null>(initialHouse)
  const [family, setFamily] = useState<string | null>(initialFamily)

  // familles présentes dans le catalogue, dans l'ordre de la roue
  const families = useMemo(() => FAMILY_ORDER.filter((f) => perfumes.some((p) => p.olfactive_family === f)), [perfumes])
  const current = houses.find((h) => h.slug === house)
  const list = perfumes.filter((p) => (!current || belongsTo(p.brand, current)) && (!family || p.olfactive_family === family))

  if (perfumes.length === 0) {
    return (
      <div className="mx-auto mt-16 max-w-md text-center text-sm leading-relaxed text-foreground/70">
        <p>{t.empty}</p>
        <Link href="/rendez-vous" className="mt-10 inline-flex h-12 items-center rounded-full bg-foreground px-8 text-background">{t.book}</Link>
      </div>
    )
  }

  const chip = (on: boolean) => `shrink-0 rounded-full border px-4 py-2 text-[11px] uppercase tracking-[0.12em] transition-colors ${on ? "border-foreground bg-foreground text-background" : "border-foreground/25 text-foreground/75"}`

  return (
    <>
      {/* filtres : maison puis famille olfactive */}
      <div className="mx-auto mt-10 max-w-6xl space-y-3">
        {houses.length > 1 && (
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:justify-center">
            <button className={chip(!house)} onClick={() => setHouse(null)}>{t.houses}</button>
            {houses.filter((h) => h.count > 0).map((h) => (
              <button key={h.slug} className={chip(house === h.slug)} onClick={() => setHouse(house === h.slug ? null : h.slug)}>{h.name}</button>
            ))}
          </div>
        )}
        {families.length > 1 && (
          <div className="no-scrollbar -mx-5 flex gap-2 overflow-x-auto px-5 sm:justify-center">
            <button className={chip(!family)} onClick={() => setFamily(null)}>{t.all}</button>
            {families.map((f) => (
              <button key={f} className={chip(family === f)} onClick={() => setFamily(family === f ? null : f)}>{familyName(f, locale)}</button>
            ))}
          </div>
        )}
        <p className="pt-2 text-center text-[11px] uppercase tracking-[0.15em] text-foreground/55">{list.length} {t.count}</p>
      </div>

      <div className="mx-auto mt-8 grid max-w-6xl grid-cols-2 gap-x-3 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {list.map((p) => (
          <Product key={p.id} product={p} />
        ))}
      </div>
    </>
  )
}
