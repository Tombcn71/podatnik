"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { Crumb, DemoNotice, LinkButton, Page } from "@/components/shared";
import { describeCase } from "@/lib/case-text";
import type { CaseItem } from "@/lib/queries";

export function CaseView({ item }: { item: CaseItem }) {
  const { t, locale } = useLocale();
  const c = describeCase(item, t, locale);
  return (
    <Page narrow>
      <Crumb label={t.case.crumb} parentTo="/account" />
      <div className="rounded-xl border p-6">
        <h2 className="text-2xl font-extrabold">{c.title}</h2>
        <p className="mt-2 text-muted-foreground">{c.note}</p>
        {item.type === "tax" && item.files.length > 0 && (
          <ul className="mt-4 divide-y rounded-lg border text-sm" aria-label={t.tax.filesTitle}>
            {item.files.map((f) => (
              <li key={f.id} className="px-3 py-2.5">
                <a href={`/api/jaaropgaaf/${f.id}`} target="_blank" rel="noopener noreferrer" className="break-all font-semibold underline">{f.name}</a>
              </li>
            ))}
          </ul>
        )}
        <DemoNotice />
        <LinkButton to="/account?tab=cases" variant="outline">{t.case.back}</LinkButton>
      </div>
    </Page>
  );
}
