import { notFound } from "next/navigation";
import { listExtensionKeys, loadIntegrations } from "@/app/actions/integrations";
import { ConnectionsView } from "@/components/pages/connections-view";
import { isLocale } from "@/lib/i18n/config";
import { requireOffice } from "@/lib/require-office";

export default async function ConnectionsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin/connections");
  const [integrations, keys] = await Promise.all([loadIntegrations(), listExtensionKeys()]);
  return <ConnectionsView integrations={integrations} keys={keys} />;
}
