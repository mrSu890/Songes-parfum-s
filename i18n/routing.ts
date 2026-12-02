import { defineRouting } from "next-intl/routing";

export const locales = ["fr", "nl", "en"] as const;

// Langues qui s'écrivent de droite à gauche
export const rtlLocales: readonly string[] = [];
export type AppLocale = (typeof locales)[number];

export const defaultLocale: AppLocale = "fr";

export const routing = defineRouting({
  locales,
  defaultLocale,
  localePrefix: "never",
});

export function isAppLocale(locale: string | undefined): locale is AppLocale {
  return !!locale && locales.includes(locale as AppLocale);
}
