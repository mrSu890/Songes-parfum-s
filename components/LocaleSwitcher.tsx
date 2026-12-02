"use client";

import { useLocale, useTranslations } from "next-intl";
import { useRouter } from "next/navigation";
import { locales } from "@/i18n/routing";

// Choix de la langue : FR · NL · EN (gardé un an dans un cookie)
export default function LocaleSwitcher() {
  const locale = useLocale();
  const t = useTranslations("LocaleSwitcher");
  const router = useRouter();

  const pick = (l: string) => {
    if (l === locale) return;
    document.cookie = `NEXT_LOCALE=${l}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`;
    router.refresh();
  };

  return (
    <div role="group" aria-label={t("label")} className="inline-flex items-center gap-3 text-[11px] uppercase tracking-[0.18em]">
      {locales.map((l) => (
        <button
          key={l}
          type="button"
          onClick={() => pick(l)}
          aria-pressed={l === locale}
          className={`cursor-pointer transition ${l === locale ? "opacity-100 underline underline-offset-4" : "opacity-50 hover:opacity-80"}`}
        >
          {l}
        </button>
      ))}
    </div>
  );
}
