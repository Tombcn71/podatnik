"use client";

import Link from "next/link";
import { useClerk } from "@clerk/nextjs";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { useSearchParams } from "next/navigation";
import { useState } from "react";
import { useDemo } from "@/components/providers/demo-provider";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Accent, Crumb, LinkButton, Page } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { describeCase } from "@/lib/case-text";
import type { CaseItem } from "@/lib/queries";
import { cn } from "@/lib/utils";

type Tab = "overview" | "cases" | "docs" | "settings";
const TABS: Tab[] = ["overview", "cases", "docs", "settings"];

function LogoutButton({ label, to }: { label: string; to: string }) {
  const { signOut } = useClerk();
  return (
    <Button variant="outline" className="mt-5 h-11 rounded-lg px-5 font-bold" onClick={() => signOut({ redirectUrl: to })}>{label}</Button>
  );
}

export function AccountView({ items }: { items: CaseItem[] }) {
  const { t, locale } = useLocale();
  const a = t.account;
  const href = useHref();
  const demo = useDemo();
  const params = useSearchParams();
  const initial = params.get("tab");
  const [tab, setTab] = useState<Tab>(TABS.includes(initial as Tab) ? (initial as Tab) : "overview");

  const caseList = (
    <>
      {items.length ? (
        items.map((item) => { const c = describeCase(item, t, locale); return (
          <div key={item.id} className="flex flex-col items-start justify-between gap-3 border-b py-4 last:border-0 sm:flex-row sm:items-center">
            <div><b>{c.title}</b><p className="text-sm text-muted-foreground">{c.note}</p></div>
            <div className="flex items-center gap-3">
              <Badge variant="secondary">{t.statuses[item.status] ?? item.status}</Badge>
              <Link href={href(`/case/${item.id}`)} className={cn(buttonVariants({ variant: "outline", size: "sm" }), "h-9 px-3 font-bold")}>{t.common.open}</Link>
            </div>
          </div>
        ); })
      ) : (
        <p className="mt-3 rounded-lg bg-muted p-5">{a.noCases}</p>
      )}
      {demo.drafts.tax && (
        <div className="flex items-center justify-between gap-3 border-b py-4"><b>{a.taxDraft}</b><LinkButton to="/tax">{t.common.continue}</LinkButton></div>
      )}
      {demo.drafts.debt && (
        <div className="flex items-center justify-between gap-3 py-4"><b>{a.debtDraft}</b><LinkButton to="/debt">{t.common.continue}</LinkButton></div>
      )}
    </>
  );

  return (
    <Page>
      <Crumb label={a.crumb} />
      <h1 className="text-4xl font-extrabold md:text-5xl">{a.crumb}<Accent /></h1>
      <div className="mt-8 grid gap-6 lg:grid-cols-[245px_1fr] lg:gap-8">
        <aside className="flex h-max gap-1 overflow-x-auto rounded-xl border p-2.5 lg:flex-col" aria-label={a.crumb}>
          {TABS.map((k) => (
            <button key={k} type="button" onClick={() => setTab(k)} aria-current={tab === k ? "page" : undefined} className={cn("rounded-lg px-3 py-3 text-left text-[13px] font-semibold whitespace-nowrap", tab === k ? "bg-muted text-navy" : "hover:bg-muted/60")}>
              {a.tabs[k]}
            </button>
          ))}
        </aside>
        <div className="rounded-xl border p-5 md:p-6">
          {tab === "overview" && (
            <>
              <h2 className="text-2xl font-extrabold">{a.overviewTitle}</h2>
              <p className="text-muted-foreground">{a.overviewText}</p>
              <div className="my-5 grid gap-3 sm:grid-cols-3">
                {([[a.statCases, items.length], [a.statDocs, demo.files.length], [a.statDrafts, Object.values(demo.drafts).filter(Boolean).length]] as const).map(([label, n]) => (
                  <div key={label} className="rounded-lg bg-muted p-4"><p className="text-xs text-muted-foreground">{label}</p><b className="text-2xl">{n}</b></div>
                ))}
              </div>
              <div className="flex flex-wrap gap-3"><LinkButton to="/tax">{a.newTax}</LinkButton><LinkButton to="/debt" variant="outline">{a.newDebt}</LinkButton></div>
              <h3 className="mt-6 text-lg font-bold">{a.recentCases}</h3>
              {caseList}
            </>
          )}
          {tab === "cases" && (<><h2 className="text-2xl font-extrabold">{a.casesTitle}</h2>{caseList}</>)}
          {tab === "docs" && (
            <>
              <h2 className="text-2xl font-extrabold">{a.docsTitle}</h2>
              <p className="text-muted-foreground">{a.docsText}</p>
              <div className="mt-4 rounded-[10px] border border-dashed border-input p-5">
                <Input type="file" multiple accept=".pdf,.png,.jpg,.jpeg" aria-label={a.docsTitle} className="h-auto py-2" onChange={(e) => demo.addFiles(Array.from(e.target.files ?? []).map((f) => f.name))} />
              </div>
              {demo.files.map((f, i) => (
                <div key={`${f}-${i}`} className="flex items-center justify-between gap-3 border-b py-4 last:border-0"><span className="break-all">{f}</span><Badge variant="secondary">{a.docsLocal}</Badge></div>
              ))}
            </>
          )}
          {tab === "settings" && (
            <>
              <h2 className="text-2xl font-extrabold">{a.settingsTitle}</h2>
              <p className="text-muted-foreground">{a.settingsText}</p>
              {CLERK_ENABLED && <LogoutButton label={a.logout} to={href("/")} />}
            </>
          )}
        </div>
      </div>
    </Page>
  );
}
