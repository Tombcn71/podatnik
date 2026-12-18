import { notFound } from "next/navigation";
import { Suspense } from "react";
import { AccountView } from "@/components/pages/account-view";
import { ensureUser } from "@/lib/auth";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { isLocale } from "@/lib/i18n/config";
import { listMyCases } from "@/lib/queries";
import { requireUser } from "@/lib/require-user";

export default async function AccountPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireUser(locale, "/account");
  const user = CLERK_ENABLED ? await ensureUser() : null;
  const items = user ? await listMyCases(user.id) : [];
  return (
    <Suspense>
      <AccountView items={items} />
    </Suspense>
  );
}
