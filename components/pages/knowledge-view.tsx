"use client";

import { useState } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Accent, ArticleCard, Crumb, Page } from "@/components/shared";
import { Input } from "@/components/ui/input";

export function KnowledgeView() {
  const { t } = useLocale();
  const [query, setQuery] = useState("");
  const q = query.trim().toLowerCase();
  const list = t.articles.filter((a) => `${a.title} ${a.summary} ${a.body}`.toLowerCase().includes(q));
  return (
    <Page>
      <Crumb label={t.knowledge.crumb} />
      <h1 className="text-4xl font-extrabold md:text-5xl">{t.knowledge.title}<Accent /></h1>
      <div className="mt-4 mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <p className="text-muted-foreground">{t.knowledge.sub}</p>
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.knowledge.placeholder} aria-label={t.knowledge.searchLabel} className="h-11 max-w-md" />
      </div>
      {list.length ? (
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((a) => <ArticleCard key={a.slug} slug={a.slug} />)}
        </div>
      ) : (
        <p className="rounded-lg bg-muted p-5">{t.knowledge.empty}</p>
      )}
    </Page>
  );
}
