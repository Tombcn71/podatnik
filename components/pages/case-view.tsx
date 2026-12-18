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
        <DemoNotice />
        <LinkButton to="/account?tab=cases" variant="outline">{t.case.back}</LinkButton>
      </div>
    </Page>
  );
}
