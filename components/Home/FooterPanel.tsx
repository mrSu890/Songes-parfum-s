"use client";

import Link from "next/link";
import { useTranslations } from "next-intl";
import HelpLink from "@/components/HelpLink";
import NewsletterSignup from "@/components/Newsletter/NewsletterSignup";
import { BUSINESS } from "@/lib/business";

/* ====================================================================
   PIED DE PAGE DE L'ACCUEIL, sous « Découvrir la boutique »
   ==================================================================== */
export default function FooterPanel() {
  const t = useTranslations("Footer");
  return (
    <footer
      className="font-dior flex w-full flex-col justify-end bg-[#154733] px-6 pt-16 text-sm text-white md:text-base"
      style={{ paddingBottom: "calc(env(safe-area-inset-bottom, 0px) + 2rem)" }}
    >
      <div className="mx-auto grid w-full max-w-6xl grid-cols-1 gap-8 md:grid-cols-2 md:gap-16">
        <div>
          <h2 className="font-info mb-4 text-[11px] font-light uppercase tracking-[0.06em]">{t("shop")}</h2>
          <ul className="space-y-2.5 text-sm font-light">
            {BUSINESS.street && <li>{BUSINESS.street}, {BUSINESS.postalCode} {BUSINESS.city}</li>}
            {BUSINESS.phone && <li><a href={`tel:${BUSINESS.phone.replace(/\s/g, "")}`} className="hover:underline">{BUSINESS.phone}</a></li>}
            <li><Link href="/about" className="hover:underline">{t("story")}</Link></li>
          </ul>
          <div className="mt-8"><NewsletterSignup /></div>
        </div>

        <div>
          <h2 className="font-info mb-4 text-[11px] font-light uppercase tracking-[0.06em]">{t("clientServices")}</h2>
          <ul className="space-y-2.5 text-sm font-light">
            <li><Link href="/rendez-vous" className="hover:underline">{t("appointment")}</Link></li>
            <li><Link href="/conseil" className="hover:underline">{t("quiz")}</Link></li>
            <li><Link href="/legal/faq" className="hover:underline">{t("faq")}</Link></li>
            <li><HelpLink className="cursor-pointer text-left hover:underline" /></li>
          </ul>
        </div>
      </div>

      <div className="mt-10 border-t border-white pt-6">
        <div className="font-info mx-auto flex max-w-6xl flex-wrap justify-center gap-4 text-center text-[11px] font-light uppercase tracking-[0.06em] md:justify-between md:gap-8">
          <Link href="/legal/legal-notice" className="hover:underline">{t("legalTerms").toUpperCase()}</Link>
          <Link href="/legal/contact" className="hover:underline">{t("contact").toUpperCase()}</Link>
          <Link href="/privacy" className="hover:underline">{t("privacyPolicy").toUpperCase()}</Link>
        </div>
      </div>
    </footer>
  );
}
