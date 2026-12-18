import { Suspense } from "react";
import { AccountView } from "@/components/pages/account-view";
import { requireUser } from "@/lib/require-user";
import { isLocale } from "@/lib/i18n/config";
import { notFound } from "next/navigation";

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireUser(locale, "/account");
  return (
    <Suspense>
      <AccountView />
    </Suspense>
  );
}
