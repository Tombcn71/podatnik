import { auth } from "@clerk/nextjs/server";
import { redirect } from "next/navigation";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { defaultLocale, type Locale } from "@/lib/i18n/config";

/** Per pagina: alleen ingelogde gebruikers. Anders naar de inlogpagina in de juiste taal. */
export async function requireUser(locale: Locale, returnTo: string) {
  if (!CLERK_ENABLED) return null;
  const { userId } = await auth();
  if (!userId) {
    const prefix = locale === defaultLocale ? "" : `/${locale}`;
    redirect(`${prefix}/sign-in?redirect_url=${encodeURIComponent(prefix + returnTo)}`);
  }
  return userId;
}
