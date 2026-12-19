"use server";

import { and, eq, ne } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { get } from "@vercel/blob";
import { canRead, cleanUitlezing, leesDocument, LEEG_UITLEZING, type Uitlezing } from "@/lib/aangifte";
import { ensureUser } from "@/lib/auth";
import { decrypt, encrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { auditLog, dossiers, jaaropgaven } from "@/lib/db/schema";

const isId = (id: string) => /^[0-9a-f-]{36}$/i.test(id);

async function office() {
  const user = await ensureUser("boekhouder");
  return user && user.role === "boekhouder" ? user : null;
}

const locked = (status: string) => status === "klaar" || status === "ingediend";

/** Eerder opgeslagen (uitgelezen of aangepaste) velden van een document. */
export async function loadVelden(fileId: string): Promise<{ uit: Uitlezing | null; status: string; approvedBy: string | null }> {
  const user = await office();
  if (!user || !isId(fileId)) return { uit: null, status: "", approvedBy: null };
  const [r] = await db.select({ enc: jaaropgaven.uitgelezenEnc, status: dossiers.status, by: dossiers.approvedBy }).from(jaaropgaven).innerJoin(dossiers, eq(dossiers.id, jaaropgaven.dossierId)).where(eq(jaaropgaven.id, fileId));
  if (!r) return { uit: null, status: "", approvedBy: null };
  return { uit: r.enc ? cleanUitlezing(JSON.parse(decrypt(r.enc))) : null, status: r.status, approvedBy: r.by };
}

/** Alle bestanden van het dossier samen uitlezen met Claude en versleuteld bewaren (bij elk bestand van het dossier). */
export async function scanDocument(fileId: string): Promise<{ ok: true; uit: Uitlezing; leesbaar: boolean } | { ok: false }> {
  const user = await office();
  if (!user || !isId(fileId)) return { ok: false };
  const [first] = await db.select({ dossierId: jaaropgaven.dossierId, status: dossiers.status }).from(jaaropgaven).innerJoin(dossiers, eq(dossiers.id, jaaropgaven.dossierId)).where(eq(jaaropgaven.id, fileId));
  if (!first || locked(first.status)) return { ok: false };
  const files = await db.select({ key: jaaropgaven.fileKey, type: jaaropgaven.contentType }).from(jaaropgaven).where(eq(jaaropgaven.dossierId, first.dossierId)).orderBy(jaaropgaven.createdAt);
  const leesbaar = files.length > 0 && files.every((f) => f.key && f.type && canRead(f.type));
  let uit = LEEG_UITLEZING;
  if (leesbaar) {
    try {
      const docs: { mediaType: string; data: string }[] = [];
      for (const f of files.slice(0, 8)) {
        const blob = await get(f.key!, { access: "private" });
        if (!blob || blob.statusCode !== 200) return { ok: false };
        docs.push({ mediaType: f.type!, data: Buffer.from(await new Response(blob.stream).arrayBuffer()).toString("base64") });
      }
      uit = await leesDocument(docs);
    } catch {
      return { ok: false };
    }
  }
  await db.update(jaaropgaven).set({ uitgelezenEnc: encrypt(JSON.stringify(uit)) }).where(eq(jaaropgaven.dossierId, first.dossierId));
  await db.insert(auditLog).values({ userId: user.id, action: "document.scan", dossierId: first.dossierId, meta: { bestanden: files.length } });
  return { ok: true, uit, leesbaar };
}

/** Aangepaste velden bewaren (alleen zolang het dossier niet is goedgekeurd). */
export async function saveVelden(fileId: string, raw: Uitlezing) {
  const user = await office();
  if (!user || !isId(fileId)) return { ok: false as const };
  const [f] = await db.select({ status: dossiers.status, dossierId: jaaropgaven.dossierId }).from(jaaropgaven).innerJoin(dossiers, eq(dossiers.id, jaaropgaven.dossierId)).where(eq(jaaropgaven.id, fileId));
  if (!f || locked(f.status)) return { ok: false as const };
  await db.update(jaaropgaven).set({ uitgelezenEnc: encrypt(JSON.stringify(cleanUitlezing(raw))) }).where(eq(jaaropgaven.dossierId, f.dossierId));
  return { ok: true as const };
}

/** Goedkeuren: gegevens vergrendeld, dossier staat klaar om in te dienen. */
export async function approveDossier(fileId: string, raw: Uitlezing) {
  const user = await office();
  if (!user || !isId(fileId)) return { ok: false as const };
  const saved = await saveVelden(fileId, raw);
  if (!saved.ok) return saved;
  const [f] = await db.select({ id: jaaropgaven.dossierId }).from(jaaropgaven).where(eq(jaaropgaven.id, fileId));
  const r = await db.update(dossiers).set({ status: "klaar", approvedBy: user.email ?? user.id, approvedAt: new Date() }).where(and(eq(dossiers.id, f.id), ne(dossiers.status, "klaar"), ne(dossiers.status, "ingediend"))).returning({ id: dossiers.id });
  if (!r.length) return { ok: false as const };
  await db.insert(auditLog).values({ userId: user.id, action: "dossier.approve", dossierId: f.id });
  revalidatePath("/admin");
  return { ok: true as const };
}

/** Afhandelen: ingevoerd in Fiscaal Gemak en ingediend. Alleen na goedkeuring. */
export async function finishDossier(fileId: string) {
  const user = await office();
  if (!user || !isId(fileId)) return { ok: false as const };
  const [f] = await db.select({ id: jaaropgaven.dossierId }).from(jaaropgaven).where(eq(jaaropgaven.id, fileId));
  if (!f) return { ok: false as const };
  const r = await db.update(dossiers).set({ status: "ingediend" }).where(and(eq(dossiers.id, f.id), eq(dossiers.status, "klaar"))).returning({ id: dossiers.id });
  if (!r.length) return { ok: false as const };
  await db.insert(auditLog).values({ userId: user.id, action: "dossier.finish", dossierId: f.id });
  revalidatePath("/admin");
  return { ok: true as const };
}
