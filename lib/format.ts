import type { Locale } from "@/lib/i18n/config";

export function euro(locale: Locale, n: number) {
  return new Intl.NumberFormat(locale === "pl" ? "pl-PL" : "nl-NL", { style: "currency", currency: "EUR" }).format(Number.isFinite(n) ? n : 0);
}
