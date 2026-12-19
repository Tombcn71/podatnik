"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ensureUser } from "@/lib/auth";
import { encrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { auditLog, zaken } from "@/lib/db/schema";
import { soortById, velden } from "@/lib/zaken";

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);
const open = (id: string) => and(eq(zaken.id, id), ne(zaken.status, "klaar"), ne(zaken.status, "ingediend"));

async function office() {
  const user = await ensureUser("boekhouder");
  return user && user.role === "boekhouder" ? user : null;
}

/** Velden en brief opslaan (alleen zolang de zaak niet is goedgekeurd). */
export async function saveZaakKantoor(id: string, soortId: string, v: Record<string, string>, brief: string | null) {
  const user = await office();
  const s = soortById(soortId);
  if (!user || !s || !isId(id)) return { ok: false as const };
  const clean = Object.fromEntries(velden(s).map((f) => [f.key, String(v[f.key] ?? "").trim().slice(0, 300)]));
  const r = await db.update(zaken).set({ veldenEnc: encrypt(JSON.stringify(clean)), ...(brief !== null ? { brief: brief.slice(0, 20000) } : {}) }).where(open(id)).returning({ id: zaken.id });
  if (!r.length) return { ok: false as const };
  await db.insert(auditLog).values({ userId: user.id, action: "zaak.edit", meta: { id } });
  return { ok: true as const };
}

/** Goedkeuren: alles wordt vergrendeld, met naam en tijd. */
export async function approveZaak(id: string, soortId: string, v: Record<string, string>, brief: string | null) {
  const user = await office();
  if (!user || !isId(id)) return { ok: false as const };
  const saved = await saveZaakKantoor(id, soortId, v, brief);
  if (!saved.ok) return saved;
  const r = await db.update(zaken).set({ status: "klaar", approvedBy: user.email ?? user.id, approvedAt: new Date() }).where(open(id)).returning({ id: zaken.id });
  if (!r.length) return { ok: false as const };
  await db.insert(auditLog).values({ userId: user.id, action: "zaak.approve", meta: { id } });
  revalidatePath("/admin");
  return { ok: true as const };
}

/** Afhandelen: brief verstuurd of aanvraag ingevoerd bij de instantie. Alleen na goedkeuring. */
export async function finishZaak(id: string) {
  const user = await office();
  if (!user || !isId(id)) return { ok: false as const };
  const r = await db.update(zaken).set({ status: "ingediend" }).where(and(eq(zaken.id, id), eq(zaken.status, "klaar"))).returning({ id: zaken.id });
  if (!r.length) return { ok: false as const };
  await db.insert(auditLog).values({ userId: user.id, action: "zaak.finish", meta: { id } });
  revalidatePath("/admin");
  return { ok: true as const };
}
