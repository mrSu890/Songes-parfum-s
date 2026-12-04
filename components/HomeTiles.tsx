"use client"

import Link from "next/link"
import { useLocale } from "next-intl"
import { BUSINESS } from "@/lib/business"

/* ====================================================================
   « La boutique » : une liste simple de liens.
   Rendez-vous, questionnaire conseil, histoire & boutique, Instagram.
   ==================================================================== */

type Row = { href: string; label: string; external?: boolean }

const COPY: Record<string, { title: string; book: string; quiz: string; story: string }> = {
  fr: { title: "La boutique", book: "Réserver une expérience", quiz: "Trouver mon parfum", story: "Notre histoire" },
  nl: { title: "De winkel", book: "Een ervaring reserveren", quiz: "Mijn parfum vinden", story: "Ons verhaal" },
  en: { title: "The shop", book: "Book an experience", quiz: "Find my perfume", story: "Our story" },
}

export default function HomeTiles() {
  const c = COPY[useLocale()] ?? COPY.fr
  const rows: Row[] = [
    { href: "/rendez-vous", label: c.book },
    { href: "/conseil", label: c.quiz },
    { href: "/about", label: c.story },
  ]
  if (BUSINESS.instagram) rows.push({ href: BUSINESS.instagram, label: "Instagram", external: true })

  return (
    <section className="mx-auto w-11/12 max-w-3xl py-20 sm:py-28">
      <h2 className="text-[26px] leading-tight sm:text-[34px]">{c.title}</h2>
      <ul className="mt-8 border-t border-foreground/25">
        {rows.map((row) => {
          const inner = (
            <>
              <span className="font-serif-title min-w-0 flex-1 truncate text-[19px] leading-tight sm:text-[22px]">{row.label}</span>
              <span aria-hidden className="text-base text-foreground/60">→</span>
            </>
          )
          const cls = "flex items-center gap-4 border-b border-foreground/25 py-5"
          return (
            <li key={row.href}>
              {row.external ? (
                <a href={row.href} target="_blank" rel="noopener noreferrer" className={cls}>
                  {inner}
                </a>
              ) : (
                <Link href={row.href} className={cls}>
                  {inner}
                </Link>
              )}
            </li>
          )
        })}
      </ul>
    </section>
  )
}
