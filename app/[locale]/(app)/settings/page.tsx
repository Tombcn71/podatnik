import { notFound } from "next/navigation";
import { SettingsView } from "@/components/pages/settings-view";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { isLocale } from "@/lib/i18n/config";
import { requireUser } from "@/lib/require-user";

export default async function SettingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale) || !CLERK_ENABLED) notFound();
  await requireUser(locale, "/settings");
  return <SettingsView />;
}
