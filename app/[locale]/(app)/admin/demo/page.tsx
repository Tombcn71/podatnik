import { notFound } from "next/navigation";
import { ExactDemo } from "@/components/demo/exact-demo";
import { isLocale } from "@/lib/i18n/config";
import { requireOffice } from "@/lib/require-office";

export default async function DemoPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin/demo");
  return (
    <div className="px-5 py-8 md:px-8">
      <ExactDemo />
    </div>
  );
}
