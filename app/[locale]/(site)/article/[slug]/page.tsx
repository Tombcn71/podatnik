import { notFound } from "next/navigation";
import { ArticleView } from "@/components/pages/article-view";
import { locales } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";

export function generateStaticParams() {
  return locales.flatMap((locale) => getDictionary(locale).articles.map((a) => ({ locale, slug: a.slug })));
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!getDictionary("pl").articles.some((a) => a.slug === slug)) notFound();
  return <ArticleView slug={slug} />;
}
