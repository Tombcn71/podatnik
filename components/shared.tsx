"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowUpRightIcon } from "lucide-react";
import { BrandIcon } from "@/components/brand/icons";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { buttonVariants } from "@/components/ui/button";
import type { CategoryId } from "@/lib/categories";
import { cn } from "@/lib/utils";

/** Paginabreedte: standaard 1280 px, "narrow" (800 px) voor formulieren en losse kaarten, zoals in het prototype. */
export function Page({ children, narrow = false, className }: { children: ReactNode; narrow?: boolean; className?: string }) {
  return <div className={cn("mx-auto w-full px-5 py-10 md:px-9 md:py-12", narrow ? "max-w-[872px]" : "max-w-page", className)}>{children}</div>;
}

export function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <div className="flex items-center gap-2 text-[11px] font-extrabold uppercase tracking-[0.12em] text-navy">
      <span className="size-2 rounded-full bg-brand-orange" aria-hidden="true" />
      {children}
    </div>
  );
}

export function Accent() {
  return <span className="text-brand-orange">.</span>;
}

export function DemoNotice() {
  const { t } = useLocale();
  return <div className="my-5 border-l-[3px] border-brand-orange bg-muted px-4 py-3.5 text-xs text-muted-foreground">{t.common.demoNotice}</div>;
}

export function Crumb({ label, parentTo = "/" }: { label: string; parentTo?: string }) {
  const { t } = useLocale();
  const href = useHref();
  return (
    <div className="mb-6 text-xs text-muted-foreground">
      <Link href={href(parentTo)} className="underline">{t.nav.home}</Link> / {label}
    </div>
  );
}

export function LinkButton({ to, children, variant = "default", className }: { to: string; children: ReactNode; variant?: "default" | "outline"; className?: string }) {
  const href = useHref();
  return (
    <Link href={href(to)} className={cn(buttonVariants({ variant }), "h-11 gap-2 rounded-lg px-5 text-sm font-bold", className)}>
      {children}
    </Link>
  );
}

export function CategoryCard({ id }: { id: CategoryId }) {
  const { t } = useLocale();
  const href = useHref();
  const c = t.categories[id];
  return (
    <Link href={href(`/category/${id}`)} className="group relative flex min-h-36 flex-col rounded-xl border bg-card p-6 hover:border-navy md:min-h-44">
      <ArrowUpRightIcon className="absolute top-5 right-5 size-5 text-muted-foreground" aria-hidden="true" />
      <BrandIcon name={id} />
      <h3 className="mt-3 text-[19px] leading-tight font-bold">{c.name}</h3>
      <span className="text-[11px] font-semibold text-muted-foreground">{c.authority}</span>
      <p className="mt-2 text-[13px] text-muted-foreground">{c.desc}</p>
    </Link>
  );
}

export function ArticleCard({ slug }: { slug: string }) {
  const { t } = useLocale();
  const href = useHref();
  const a = t.articles.find((x) => x.slug === slug);
  if (!a) return null;
  return (
    <Link href={href(`/article/${a.slug}`)} className="flex min-h-44 flex-col gap-2 rounded-xl border bg-card p-5 hover:border-navy">
      <span className="text-[11px] font-extrabold text-navy">{t.categories[a.category].authority}</span>
      <h3 className="text-lg font-bold leading-snug">{a.title}</h3>
      <p className="text-[13px] text-muted-foreground">{a.summary}</p>
      <span className="mt-auto inline-flex items-center gap-1 text-[13px] font-bold">
        {t.common.readGuide} <ArrowUpRightIcon className="size-3.5" aria-hidden="true" />
      </span>
    </Link>
  );
}
