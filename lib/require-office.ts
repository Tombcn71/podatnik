import { notFound } from "next/navigation";
import { ensureUser } from "@/lib/auth";
import { requireUser } from "@/lib/require-user";
import type { Locale } from "@/lib/i18n/config";

/** Alleen voor boekhouders (rol in Clerk: publicMetadata.role = "boekhouder"). Anderen zien een 404. */
export async function requireOffice(locale: Locale, returnTo: string) {
  await requireUser(locale, returnTo);
  const user = await ensureUser("boekhouder");
  if (!user || user.role !== "boekhouder") notFound();
  return user;
}
