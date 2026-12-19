import { euro } from "@/lib/format";
import { format } from "@/lib/i18n/dictionaries";
import type { Dictionary } from "@/lib/i18n/dictionaries/pl";
import type { Locale } from "@/lib/i18n/config";
import { INSTANTIE_NAAM, soortById } from "@/lib/zaken";
import type { CaseItem } from "@/lib/queries";

export function describeCase(item: CaseItem, t: Dictionary, locale: Locale) {
  if (item.type === "zaak") {
    const s = soortById(item.soort);
    return { title: s ? s.titel[locale] : item.soort, note: s ? INSTANTIE_NAAM[s.instantie][locale] : "" };
  }
  if (item.type === "tax") return { title: format(t.tax.caseTitle, { year: item.jaar }), note: format(t.tax.caseNote, { income: euro(locale, item.income) }) };
  return { title: t.debt.caseTitle, note: format(t.debt.caseNote, { amount: euro(locale, item.amount), months: item.months }) };
}
