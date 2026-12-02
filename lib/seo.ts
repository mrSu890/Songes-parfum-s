import type { Metadata } from "next"
import { BUSINESS } from "@/lib/business"

/* ====================================================================
   RÉFÉRENCEMENT (SEO) : tous les textes que Google voit sont ici, faciles à modifier.
   ==================================================================== */

export const SITE = (process.env.NEXT_PUBLIC_SITE_URL || "https://songes-parfumes.vercel.app").replace(/\/$/, "")
export const SITE_NAME = "Songes parfumés"

// Titre et description de la page d'accueil (ce qui s'affiche dans Google), par langue.
export const HOME_COPY: Record<string, { title: string; description: string }> = {
  fr: {
    title: "Songes parfumés — Parfumerie à Bruxelles",
    description: "Parfumerie à Bruxelles. Découvrez nos parfums, prenez rendez-vous pour un conseil personnalisé en boutique.",
  },
  nl: {
    title: "Songes parfumés — Parfumerie in Brussel",
    description: "Parfumerie in Brussel. Ontdek onze geuren en maak een afspraak voor persoonlijk advies in de winkel.",
  },
  en: {
    title: "Songes parfumés — Perfumery in Brussels",
    description: "Perfumery in Brussels. Discover our fragrances and book an appointment for personal advice in store.",
  },
}

export function homeCopy(locale?: string) {
  return HOME_COPY[locale ?? "fr"] ?? HOME_COPY.fr
}

export const HOME_TITLE = HOME_COPY.fr.title
export const HOME_DESCRIPTION = HOME_COPY.fr.description

// Pages officielles (Instagram, TikTok…) : adresses complètes entre guillemets, séparées par des virgules.
export const SAME_AS: string[] = BUSINESS.instagram ? [BUSINESS.instagram] : []

// Textes des pages fixes
export const PAGES = {
  about: {
    path: "/about",
    title: "Notre histoire — Songes parfumés",
    description: "L'histoire de Songes parfumés et notre boutique à Bruxelles.",
  },
  appointment: {
    path: "/rendez-vous",
    title: "Prendre rendez-vous — Songes parfumés",
    description: "Réservez un moment de conseil, de découverte ou un atelier dans notre boutique à Bruxelles.",
  },
  quiz: {
    path: "/conseil",
    title: "Trouver mon parfum — Songes parfumés",
    description: "Quelques questions pour vous proposer les parfums qui vous ressemblent.",
  },
} as const

export function pageMeta(opts: {
  title: string
  description: string
  path: string
  image?: string | null
  type?: "website" | "article"
}): Metadata {
  const { title, description, path, image } = opts
  const url = `${SITE}${path}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      siteName: SITE_NAME,
      type: opts.type ?? "website",
      ...(image ? { images: [{ url: image, alt: title }] } : {}),
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title,
      description,
      ...(image ? { images: [image] } : {}),
    },
  }
}

// Données structurées : disent à Google « c'est une parfumerie à Bruxelles »
export function organizationJsonLd(locale?: string) {
  const address = BUSINESS.street
    ? {
        address: {
          "@type": "PostalAddress",
          streetAddress: BUSINESS.street,
          postalCode: BUSINESS.postalCode,
          addressLocality: BUSINESS.city,
          addressCountry: "BE",
        },
      }
    : {}
  return [
    {
      "@context": "https://schema.org",
      "@type": "Store",
      "@id": `${SITE}/#organization`,
      name: SITE_NAME,
      url: SITE,
      logo: `${SITE}/api/favicon`,
      description: homeCopy(locale).description,
      ...(BUSINESS.phone ? { telephone: BUSINESS.phone } : {}),
      ...address,
      ...(SAME_AS.length ? { sameAs: SAME_AS } : {}),
    },
    {
      "@context": "https://schema.org",
      "@type": "WebSite",
      "@id": `${SITE}/#website`,
      name: SITE_NAME,
      url: SITE,
      inLanguage: locale ?? "fr",
      publisher: { "@id": `${SITE}/#organization` },
    },
  ]
}
