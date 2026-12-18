import { notFound } from "next/navigation";
import { CategoryView } from "@/components/pages/category-view";
import { CATEGORY_IDS, isCategoryId } from "@/lib/categories";
import { locales } from "@/lib/i18n/config";

export function generateStaticParams() {
  return locales.flatMap((locale) => CATEGORY_IDS.map((slug) => ({ locale, slug })));
}

export default async function CategoryPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  if (!isCategoryId(slug)) notFound();
  return <CategoryView id={slug} />;
}
