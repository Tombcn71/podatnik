import { defaultLocale, type Locale } from "@/lib/i18n/config";

export const prefixFor = (locale: Locale) => (locale === defaultLocale ? "" : `/${locale}`);
export const dateFmt = (locale: Locale, d: Date) => d.toLocaleDateString(locale === "pl" ? "pl-PL" : "nl-NL");
export const dateTimeFmt = (locale: Locale, d: Date) => d.toLocaleString(locale === "pl" ? "pl-PL" : "nl-NL", { dateStyle: "short", timeStyle: "short" });
