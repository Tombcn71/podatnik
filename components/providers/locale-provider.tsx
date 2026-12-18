"use client";

import { createContext, useContext, type ReactNode } from "react";
import { defaultLocale, type Locale } from "@/lib/i18n/config";
import type { Dictionary } from "@/lib/i18n/dictionaries/pl";

type Value = { locale: Locale; t: Dictionary };
const LocaleContext = createContext<Value | null>(null);

export function LocaleProvider({ locale, dictionary, children }: { locale: Locale; dictionary: Dictionary; children: ReactNode }) {
  return <LocaleContext.Provider value={{ locale, t: dictionary }}>{children}</LocaleContext.Provider>;
}

export function useLocale() {
  const value = useContext(LocaleContext);
  if (!value) throw new Error("useLocale buiten LocaleProvider");
  return value;
}

/** Pad met taalvoorvoegsel; de standaardtaal heeft er geen: href("/tax") → "/tax" (pl) of "/nl/tax" (nl). */
export function useHref() {
  const { locale } = useLocale();
  return (path: string) => {
    if (locale === defaultLocale) return path;
    return path === "/" ? `/${locale}` : `/${locale}${path}`;
  };
}
