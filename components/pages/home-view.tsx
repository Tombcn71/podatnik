"use client";

import { BrandIcon } from "@/components/brand/icons";
import { HeroIllustration } from "@/components/brand/hero-illustration";
import { useLocale } from "@/components/providers/locale-provider";
import { Accent, ArticleCard, CategoryCard, Eyebrow, LinkButton } from "@/components/shared";
import { CATEGORY_IDS } from "@/lib/categories";

export function HomeView() {
  const { t } = useLocale();
  const h = t.home;
  return (
    <>
      <section className="mx-auto grid max-w-page items-center gap-6 px-5 py-10 md:px-9 lg:grid-cols-[1.15fr_.85fr] lg:gap-[54px] lg:pt-20 lg:pb-14">
        <div>
          <Eyebrow>{h.eyebrow}</Eyebrow>
          <h1 className="mt-[19px] mb-5 text-[42px] min-[481px]:text-[clamp(38px,5.2vw,68px)] leading-[1.08] font-extrabold tracking-[-0.05em]">
            {h.titleLine1}
            <br />
            {h.titleLine2}
            <Accent />
          </h1>
          <p className="max-w-xl text-[17px] text-muted-foreground">{h.lead}</p>
          <div className="mt-[27px] flex flex-wrap gap-[11px]">
            <LinkButton to="/tax">{h.ctaTax} →</LinkButton>
            <LinkButton to="/debt" variant="outline">{h.ctaDebt}</LinkButton>
          </div>
          <ul className="mt-[22px] flex flex-wrap gap-x-6 gap-y-1 text-xs text-muted-foreground">
            {h.trust.map((x) => (
              <li key={x}><span className="mr-1.5 font-extrabold text-navy">✓</span>{x}</li>
            ))}
          </ul>
        </div>
        <div className="relative grid min-h-[230px] place-items-center rounded-[18px] bg-muted p-3 sm:min-h-[310px] sm:p-[22px]">
          <HeroIllustration />
          <div className="absolute right-[13px] bottom-[15px] flex items-center gap-2.5 rounded-[10px] border bg-background px-4 py-3 text-xs font-bold">
            <BrandIcon name="status" className="size-6 text-navy" />
            {h.sticker}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-page px-5 py-12 md:px-9">
        <h2 className="text-[28px] font-extrabold md:text-[32px]">{h.topicsTitle}</h2>
        <p className="mt-2 mb-6 text-muted-foreground">{h.topicsSub}</p>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {CATEGORY_IDS.map((id) => <CategoryCard key={id} id={id} />)}
        </div>
      </section>

      <section className="bg-muted py-12">
        <div className="mx-auto max-w-page px-5 md:px-9">
          <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
            <div>
              <Eyebrow>{h.stepsEyebrow}</Eyebrow>
              <h2 className="mt-2 text-[28px] font-extrabold md:text-[32px]">{h.stepsTitle}</h2>
              <p className="mt-2 text-muted-foreground">{h.stepsSub}</p>
            </div>
            <LinkButton to="/tax">{h.stepsStart} →</LinkButton>
          </div>
          <div className="mt-6 grid grid-cols-1 gap-3 min-[480px]:grid-cols-2 lg:grid-cols-4">
            {h.steps.map((s, i) => (
              <div key={s.title} className="rounded-xl border bg-background p-5">
                <div className="mb-4 text-[11px] font-extrabold text-navy">{h.stepLabel} {String(i + 1).padStart(2, "0")}</div>
                <h3 className="mb-2 text-[17px] font-bold">{s.title}</h3>
                <p className="text-[13px] text-muted-foreground">{s.text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-page px-5 py-12 md:px-9">
        <div className="mb-6 flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h2 className="text-[28px] font-extrabold md:text-[32px]">{h.kbTitle}</h2>
            <p className="mt-2 text-muted-foreground">{h.kbSub}</p>
          </div>
          <LinkButton to="/knowledge" variant="outline">{h.kbAll} →</LinkButton>
        </div>
        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {t.articles.slice(0, 3).map((a) => <ArticleCard key={a.slug} slug={a.slug} />)}
        </div>
      </section>
    </>
  );
}
