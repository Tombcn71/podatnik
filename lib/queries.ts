import { desc, eq, inArray } from "drizzle-orm";
import { db } from "@/lib/db";
import { dossiers, jaaropgaven, regelingen, zaken } from "@/lib/db/schema";

export type CaseItem =
  | { id: string; type: "tax"; jaar: number; income: number; status: string; createdAt: string; files: { id: string; name: string }[] }
  | { id: string; type: "debt"; amount: number; months: number; status: string; createdAt: string }
  | { id: string; type: "zaak"; soort: string; status: string; createdAt: string };

/** Alleen de zaken van deze gebruiker (de controle op eigenaar zit in de query). */
export async function listMyCases(userId: string): Promise<CaseItem[]> {
  const [d, r, z] = await Promise.all([
    db.select().from(dossiers).where(eq(dossiers.userId, userId)).orderBy(desc(dossiers.createdAt)),
    db.select().from(regelingen).where(eq(regelingen.userId, userId)).orderBy(desc(regelingen.createdAt)),
    db.select({ id: zaken.id, soort: zaken.soort, status: zaken.status, createdAt: zaken.createdAt }).from(zaken).where(eq(zaken.userId, userId)).orderBy(desc(zaken.createdAt)),
  ]);
  const f = d.length ? await db.select({ id: jaaropgaven.id, dossierId: jaaropgaven.dossierId, name: jaaropgaven.bestandsnaam }).from(jaaropgaven).where(inArray(jaaropgaven.dossierId, d.map((x) => x.id))) : [];
  const items: CaseItem[] = [
    ...d.map((x): CaseItem => ({ id: x.id, type: "tax", jaar: x.jaar, income: Number((x.intake as { income?: string } | null)?.income ?? 0), status: x.status, createdAt: x.createdAt.toISOString(), files: f.filter((y) => y.dossierId === x.id).map((y) => ({ id: y.id, name: y.name ?? "bestand" })) })),
    ...z.map((x): CaseItem => ({ id: x.id, type: "zaak", soort: x.soort, status: x.status, createdAt: x.createdAt.toISOString() })),
    ...r.map((x): CaseItem => ({ id: x.id, type: "debt", amount: x.bedrag, months: x.termijnen, status: x.status, createdAt: x.createdAt.toISOString() })),
  ];
  return items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}

export async function getMyCase(userId: string, id: string): Promise<CaseItem | null> {
  if (!/^[0-9a-f-]{36}$/i.test(id)) return null;
  const all = await listMyCases(userId);
  return all.find((c) => c.id === id) ?? null;
}

