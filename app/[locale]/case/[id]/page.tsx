import { notFound } from "next/navigation";
import { CaseView } from "@/components/pages/case-view";
import { ensureUser } from "@/lib/auth";
import { isLocale } from "@/lib/i18n/config";
import { getMyCase } from "@/lib/queries";
import { requireUser } from "@/lib/require-user";

export default async function CasePage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  await requireUser(locale, `/case/${id}`);
  const user = await ensureUser();
  const item = user ? await getMyCase(user.id, id) : null;
  if (!item) notFound();
  return <CaseView item={item} />;
}
