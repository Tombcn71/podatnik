import type { Locale } from "../config";
import { nl } from "./nl";
import { pl, type Dictionary } from "./pl";

const dictionaries: Record<Locale, Dictionary> = { pl, nl };

export function getDictionary(locale: Locale): Dictionary {
  return dictionaries[locale];
}

export type { Dictionary };

/** Vervangt {sleutel} in een tekst. */
export function format(text: string, values: Record<string, string | number>) {
  return text.replace(/\{(\w+)\}/g, (_, k: string) => String(values[k] ?? ""));
}
