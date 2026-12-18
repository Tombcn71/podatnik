import { notFound } from "next/navigation";
import { CaseView } from "@/components/pages/case-view";
import { isLocale } from "@/lib/i18n/config";
import { requireUser } from "@/lib/require-user";

export default async function CasePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  await requireUser(locale, `/case/${id}`);
  return <CaseView id={Number(id)} />;
}
