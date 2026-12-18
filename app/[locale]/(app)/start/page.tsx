import { notFound, redirect } from "next/navigation";
import { ensureUser } from "@/lib/auth";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { requireUser } from "@/lib/require-user";

/** Na het inloggen: boekhouders naar Kantoor, klanten naar hun omgeving. */
export default async function StartPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireUser(locale, "/start");
  const user = await ensureUser();
  const prefix = locale === defaultLocale ? "" : `/${locale}`;
  redirect(user?.role === "boekhouder" ? `${prefix}/admin` : `${prefix}/account`);
}
