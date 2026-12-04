"use client";

import React from 'react';
import { Wordmark } from "@/components/Brand/Logo"
import Link from "next/link"
import HelpLink from "@/components/HelpLink";
import { usePathname } from "next/navigation";
import { useBrandPage } from "@/lib/useBrandPage";
import { useTranslations } from "next-intl";
import { BUSINESS } from "@/lib/business";
import HomeTiles from "./HomeTiles";
import NewsletterSignup from "./Newsletter/NewsletterSignup";


// Version TheWave du pied de page : rose pâle pastel en Liquid Glass
const WAVE_INK = "#3b1a1d"
const WAVE_GLASS = {
  "--glass-color": "#f9d3d5",
  "--navbar-bg": "#f9d3d5",
  "--glass-tint": "72%",
  color: WAVE_INK,
} as React.CSSProperties

// Fondu sur les bords pour que l'image se fonde dans le fond de la page
const softEdges: React.CSSProperties = {
  WebkitMaskImage:
    "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%), linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
  WebkitMaskComposite: "source-in",
  maskImage:
    "linear-gradient(to bottom, transparent 0%, black 12%, black 88%, transparent 100%), linear-gradient(to right, transparent 0%, black 12%, black 88%, transparent 100%)",
  maskComposite: "intersect",
};

const Footer: React.FC = () => {
  const t = useTranslations("Footer");
  const isWave = useBrandPage() === "thewave";
  const pathname = usePathname();
  const ink = isWave ? { color: WAVE_INK } : undefined;

  return (
    <>
      {/* « La boutique » (rendez-vous, conseil, histoire) : sur les collections et les fiches parfums */}
      {pathname?.startsWith("/collections/") || pathname?.startsWith("/product/") ? <HomeTiles /> : null}

      <footer
        className={
          isWave
            ? "relative liquid-glass px-6 py-10 text-sm md:text-base font-dior"
            : "relative arch-surface px-6 py-10 text-sm md:text-base font-dior"
        }
        style={isWave ? WAVE_GLASS : undefined}
      >
        {/* Email Signup */}
        <div className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-10">
          <div>
            <h2 className="font-info mb-4 text-[11px] font-light uppercase tracking-[0.06em]">{t("shop")}</h2>
            <ul className="space-y-3 text-sm font-light">
              {BUSINESS.street && (
                <li style={ink}>
                  {BUSINESS.street}, {BUSINESS.postalCode} {BUSINESS.city}
                </li>
              )}
              {BUSINESS.phone && (
                <li>
                  <a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="hover:underline" style={ink}>{BUSINESS.phone}</a>
                </li>
              )}
              <li><Link href="/about" className="hover:underline" style={ink}>{t("story")}</Link></li>
              {BUSINESS.instagram && (
                <li><a href={BUSINESS.instagram} target="_blank" rel="noopener noreferrer" className="hover:underline" style={ink}>Instagram</a></li>
              )}
            </ul>
          </div>

          {/* Client Services */}
          <div>
            <h2 className="font-info mb-4 text-[11px] font-light uppercase tracking-[0.06em]">{t("clientServices")}</h2>
            <ul className="space-y-3 text-sm font-light">
              <li><Link href="/rendez-vous" className="hover:underline" style={ink}>{t("appointment")}</Link></li>
              <li><Link href="/conseil" className="hover:underline" style={ink}>{t("quiz")}</Link></li>
              <li><Link href="/legal/faq" className="hover:underline" style={ink}>{t("faq")}</Link></li>
              <li><HelpLink className="cursor-pointer text-left hover:underline" style={ink} /></li>
            </ul>
          </div>

          {/* Logo */}
          <div className="flex justify-start md:justify-center items-center md:items-start">
            <div className="w-[150px]" style={ink}>
              <Wordmark className="block h-auto w-full" />
            </div>
          </div>
        </div>

        <div className="mt-14"><NewsletterSignup style={ink} /></div>

        {/* Bottom links */}
        <div className={isWave ? "border-t border-current mt-16 pt-6" : "border-t border-white mt-16 pt-6"}>
          <div className="max-w-6xl mx-auto flex flex-wrap justify-center md:justify-between font-info text-[11px] font-light uppercase tracking-[0.06em] gap-4 md:gap-8 text-center">
            <Link href="/legal/legal-notice" className="hover:underline" style={ink}>{t("legalTerms").toUpperCase()}</Link>
            <Link href="/legal/contact" className="hover:underline" style={ink}>{t("contact").toUpperCase()}</Link>
            <Link href="/privacy" className="hover:underline" style={ink}>{t("privacyPolicy").toUpperCase()}</Link>
          </div>
        </div>
      </footer>
    </>
  );
};

export default Footer;
