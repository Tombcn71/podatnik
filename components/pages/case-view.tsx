"use client";

import { useDemo } from "@/components/providers/demo-provider";
import { useLocale } from "@/components/providers/locale-provider";
import { Crumb, DemoNotice, LinkButton, Page } from "@/components/shared";

export function CaseView({ id }: { id: number }) {
  const { t } = useLocale();
  const { cases } = useDemo();
  const c = cases[id];
  return (
    <Page narrow>
      <Crumb label={t.case.crumb} parentTo="/account" />
      <div className="rounded-xl border p-6">
        <h2 className="text-2xl font-extrabold">{c?.title ?? t.case.missing}</h2>
        <p className="mt-2 text-muted-foreground">{c?.note}</p>
        <DemoNotice />
        <LinkButton to="/account?tab=cases" variant="outline">{t.case.back}</LinkButton>
      </div>
    </Page>
  );
}
