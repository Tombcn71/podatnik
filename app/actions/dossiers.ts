"use server";

import { db } from "@/lib/db";
import { auditLog, dossiers, regelingen } from "@/lib/db/schema";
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
