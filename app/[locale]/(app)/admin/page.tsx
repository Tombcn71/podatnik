import { notFound } from "next/navigation";
import { IntakeFlow } from "@/components/office/intake-flow";
import { isLocale } from "@/lib/i18n/config";
import { requireOffice } from "@/lib/require-office";

export default async function OverviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin");
  return (
    <div className="px-5 py-8 md:px-8">
      <IntakeFlow />
    </div>
  );
}
