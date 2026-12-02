"use client"

import Link from "next/link"
import { useLocale } from "next-intl"
import CountUp from "@/components/CountUp"
import SectionTitle from "@/components/SectionTitle"
import { BUSINESS } from "@/lib/business"

/* ====================================================================
   « La boutique » : une liste typographique, un grand mot par ligne.
   Rendez-vous, questionnaire conseil, histoire & boutique, Instagram.
   ==================================================================== */

type Row = { href: string; label: string; external?: boolean }

const COPY: Record<string, { title: string; book: string; quiz: string; story: string }> = {
  fr: { title: "La boutique", book: "Prendre rendez-vous", quiz: "Trouver mon parfum", story: "Notre histoire" },
  nl: { title: "De winkel", book: "Afspraak maken", quiz: "Mijn parfum vinden", story: "Ons verhaal" },
  en: { title: "The shop", book: "Book an appointment", quiz: "Find my perfume", story: "Our story" },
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
    <section className="mx-auto w-11/12 max-w-5xl py-32 sm:py-48">
      <p className="text-[11px] font-light uppercase tracking-[0.06em]">
        <CountUp value={rows.length} prefix="( " suffix=" )" />
      </p>
      <div className="mt-3">
        <SectionTitle className="text-[28px] font-extrabold leading-none tracking-[-0.045em] sm:text-[44px]" lineClassName="!opacity-25">
          {c.title}
        </SectionTitle>
      </div>

      <ul className="-mx-3 mt-14 border-t border-foreground/50 sm:-mx-5 sm:mt-20">
        {rows.map((row, i) => {
          const inner = (
            <>
              <span className="w-8 shrink-0 text-[9px] font-light tracking-[0.3em] sm:w-14 sm:text-[11px]">{String(i + 1).padStart(2, "0")}</span>
              <span className="min-w-0 flex-1 truncate text-[26px] font-extrabold leading-none tracking-[-0.04em] transition group-hover:translate-x-1 sm:text-[52px]">
                {row.label}
              </span>
              <span aria-hidden className="text-lg opacity-40 transition group-hover:opacity-100">→</span>
            </>
          )
          const cls = "group flex items-center gap-3 border-b border-foreground/50 px-3 py-6 sm:gap-5 sm:px-5 sm:py-9"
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
