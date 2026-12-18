"use server";

import { db } from "@/lib/db";
import { and, eq } from "drizzle-orm";
import { auditLog, dossiers, jaaropgaven, regelingen } from "@/lib/db/schema";
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES, type UploadedFile } from "@/lib/upload";
import { ensureUser } from "@/lib/auth";

const num = (v: unknown, max = 10_000_000) => {
  const n = Math.round(Number(v));
  return Number.isFinite(n) && n >= 0 && n <= max ? n : null;
};
const text = (v: unknown, max = 200) => String(v ?? "").slice(0, max);

export type SaveResult = { ok: true; id: string } | { ok: false; error: "auth" | "invalid" };

/** Aangifte-intake opslaan (één dossier per klant per jaar; opnieuw opslaan werkt het bij). */
export async function saveTaxDossier(input: Record<string, unknown>): Promise<SaveResult> {
  const user = await ensureUser();
  if (!user) return { ok: false, error: "auth" };
  const jaar = num(input.year, 2100);
  const income = num(input.income);
  const withheld = num(input.withheld);
  if (!jaar || jaar < 2020 || income === null || withheld === null) return { ok: false, error: "invalid" };

  const intake = {
    name: text(input.name), residence: text(input.residence), income: String(income), withheld: String(withheld),
    partner: text(input.partner), foreign: text(input.foreign), home: text(input.home), extra: text(input.extra),
  };
  const [row] = await db
    .insert(dossiers)
    .values({ userId: user.id, jaar, status: "controle", intake })
    .onConflictDoUpdate({ target: [dossiers.userId, dossiers.jaar], set: { intake, updatedAt: new Date() } })
    .returning({ id: dossiers.id });
  await linkFiles(row.id, user.id, input.files);
  await db.insert(auditLog).values({ userId: user.id, action: "dossier.save", dossierId: row.id });
  return { ok: true, id: row.id };
}

/** Verzoek om betalingsregeling opslaan (niets wordt naar een instantie gestuurd). */
export async function saveDebtRequest(input: Record<string, unknown>): Promise<SaveResult> {
  const user = await ensureUser();
  if (!user) return { ok: false, error: "auth" };
  const bedrag = num(input.amount);
  const termijnen = num(input.months, 120);
  if (!bedrag || !termijnen || termijnen < 1) return { ok: false, error: "invalid" };
  const [row] = await db
    .insert(regelingen)
    .values({ userId: user.id, soort: text(input.kind), bedrag, termijnen, referentie: text(input.reference, 80) })
    .returning({ id: regelingen.id });
  await db.insert(auditLog).values({ userId: user.id, action: "regeling.save", meta: { id: row.id } });
  return { ok: true, id: row.id };
}

/** Koppelt geüploade bestanden aan het dossier. Alleen bestanden uit de eigen map van de gebruiker worden geaccepteerd. */
async function linkFiles(dossierId: string, userId: string, raw: unknown) {
  let files: UploadedFile[] = [];
  try {
    files = JSON.parse(String(raw ?? "[]"));
  } catch {
    return;
  }
  for (const f of files.slice(0, 20)) {
    if (typeof f?.pathname !== "string" || !f.pathname.startsWith(`jaaropgaven/${userId}/`)) continue;
    if (!UPLOAD_TYPES.includes(f.type) || !(f.size > 0 && f.size <= UPLOAD_MAX_BYTES)) continue;
    const bestaat = await db.select({ id: jaaropgaven.id }).from(jaaropgaven).where(and(eq(jaaropgaven.dossierId, dossierId), eq(jaaropgaven.fileKey, f.pathname)));
    if (bestaat.length) continue;
    await db.insert(jaaropgaven).values({ dossierId, fileKey: f.pathname, bestandsnaam: text(f.name, 120), contentType: f.type, grootte: Math.round(f.size) });
  }
}
