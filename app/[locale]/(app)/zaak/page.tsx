import { notFound } from "next/navigation";
import { LoketView } from "@/components/pages/loket-view";
import { isLocale } from "@/lib/i18n/config";
import { requireUser } from "@/lib/require-user";

export default async function ZaakLoket({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireUser(locale, "/zaak");
  return <LoketView />;
}
