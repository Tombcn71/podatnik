"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ensureUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { auditLog, regelingen } from "@/lib/db/schema";

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

async function office() {
  const user = await ensureUser("boekhouder");
  return user && user.role === "boekhouder" ? user : null;
}

/** Tekst van de brief aanpassen; alleen zolang hij niet is goedgekeurd. */
export async function saveBrief(id: string, content: string) {
  const user = await office();
  if (!user || !isId(id)) return { ok: false as const };
  const r = await db.update(regelingen).set({ brief: content.slice(0, 20000) }).where(and(eq(regelingen.id, id), ne(regelingen.status, "klaar"), ne(regelingen.status, "ingediend"))).returning({ id: regelingen.id });
  if (!r.length) return { ok: false as const };
  await db.insert(auditLog).values({ userId: user.id, action: "brief.edit", meta: { id } });
  return { ok: true as const };
}

/** Goedkeuren: tekst wordt vergrendeld, met naam en tijd. */
export async function approveBrief(id: string) {
  const user = await office();
  if (!user || !isId(id)) return { ok: false as const };
  const r = await db.update(regelingen).set({ status: "klaar", approvedBy: user.email ?? user.id, approvedAt: new Date() }).where(and(eq(regelingen.id, id), ne(regelingen.status, "klaar"), ne(regelingen.status, "ingediend"))).returning({ id: regelingen.id });
  if (!r.length) return { ok: false as const };
  await db.insert(auditLog).values({ userId: user.id, action: "brief.approve", meta: { id } });
  revalidatePath("/admin");
  return { ok: true as const };
}

/** Afgehandeld: de brief is verstuurd. Alleen na goedkeuring. */
export async function finishRegeling(id: string) {
  const user = await office();
  if (!user || !isId(id)) return { ok: false as const };
  const r = await db.update(regelingen).set({ status: "ingediend" }).where(and(eq(regelingen.id, id), eq(regelingen.status, "klaar"))).returning({ id: regelingen.id });
  if (!r.length) return { ok: false as const };
  await db.insert(auditLog).values({ userId: user.id, action: "regeling.finish", meta: { id } });
  revalidatePath("/admin");
  return { ok: true as const };
}
