"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ensureUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { auditLog, dossiers } from "@/lib/db/schema";

export const STATUSSEN = ["upload", "controle", "klaar", "ingediend", "uitbetaald"] as const;
export type Status = (typeof STATUSSEN)[number];

/** Status van een dossier wijzigen. Alleen boekhouders. */
export async function setDossierStatus(dossierId: string, status: Status) {
  const user = await ensureUser("boekhouder");
  if (!user || user.role !== "boekhouder") return { ok: false as const };
  if (!STATUSSEN.includes(status) || !/^[0-9a-f-]{36}$/i.test(dossierId)) return { ok: false as const };
  await db.update(dossiers).set({ status, updatedAt: new Date() }).where(eq(dossiers.id, dossierId));
  await db.insert(auditLog).values({ userId: user.id, action: "dossier.status", dossierId, meta: { status } });
  revalidatePath("/admin");
  revalidatePath("/nl/admin");
  return { ok: true as const };
}
