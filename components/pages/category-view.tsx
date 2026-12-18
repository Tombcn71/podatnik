"use client";

import { useLocale } from "@/components/providers/locale-provider";
import { Accent, ArticleCard, Crumb, DemoNotice, Eyebrow, LinkButton, Page } from "@/components/shared";
import type { CategoryId } from "@/lib/categories";

export function CategoryView({ id }: { id: CategoryId }) {
  const { t } = useLocale();
  const c = t.categories[id];
  const articles = t.articles.filter((a) => a.category === id);
  return (
    <Page>
      <Crumb label={c.name} />
      <Eyebrow>{c.authority}</Eyebrow>
      <h1 className="mt-4 text-4xl font-extrabold md:text-5xl">{c.name}<Accent /></h1>
      <p className="mt-4 max-w-xl text-[17px] text-muted-foreground">{c.desc}</p>
      <div className="mt-6 flex flex-wrap gap-3">
        {id === "podatki" ? (
          <LinkButton to="/tax">{t.category.ctaTax} →</LinkButton>
        ) : id === "raty" ? (
          <LinkButton to="/debt">{t.category.ctaDebt} →</LinkButton>
        ) : (
          <LinkButton to="/knowledge">{t.category.ctaGuides}</LinkButton>
        )}
      </div>
      <h2 className="mt-12 mb-6 text-[28px] font-extrabold">{t.common.usefulInfo}</h2>
      <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {articles.map((a) => <ArticleCard key={a.slug} slug={a.slug} />)}
      </div>
      <DemoNotice />
    </Page>
  );
}
