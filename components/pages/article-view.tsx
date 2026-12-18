"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { Crumb, Eyebrow, LinkButton, Page } from "@/components/shared";

export function ArticleView({ slug }: { slug: string }) {
  const { t } = useLocale();
  const a = t.articles.find((x) => x.slug === slug);
  if (!a) return null;
  return (
    <Page>
      <div className="max-w-3xl">
        <Crumb label={t.article.crumb} parentTo="/knowledge" />
        <Eyebrow>{t.categories[a.category].authority}</Eyebrow>
        <h1 className="mt-4 text-4xl font-extrabold">{a.title}</h1>
        <p className="mt-4 text-[17px] text-muted-foreground">{a.summary}</p>
        <p className="my-4 text-muted-foreground">{a.body}</p>
        <div className="my-5 border-l-[3px] border-brand-orange bg-muted px-4 py-3.5 text-xs text-muted-foreground">{t.article.notice}</div>
        <div className="flex flex-wrap gap-3">
          <LinkButton to="/knowledge" variant="outline">{t.article.backToGuides}</LinkButton>
          {a.category === "podatki" && <LinkButton to="/tax">{t.article.ctaTax}</LinkButton>}
          {a.category === "raty" && <LinkButton to="/debt">{t.article.ctaDebt}</LinkButton>}
        </div>
      </div>
    </Page>
  );
}
