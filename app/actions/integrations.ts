"use server";

import { randomBytes } from "node:crypto";
import { desc, eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { ensureUser } from "@/lib/auth";
import { decrypt, encrypt, hashApiKey } from "@/lib/crypto";
import { db } from "@/lib/db";
import { auditLog, extensionKeys, integrations } from "@/lib/db/schema";

async function office() {
  const user = await ensureUser("boekhouder");
  return user && user.role === "boekhouder" ? user : null;
}
const text = (v: unknown, max = 300) => String(v ?? "").trim().slice(0, max);
const refresh = () => {
  revalidatePath("/admin/connections");
  revalidatePath("/nl/admin/connections");
};

export type ExactConfig = { apiUrl: string; apiId: string; apiKey: string };
export type TaskovskyConfig = { addresses: string };

/** Niet-geheime velden voor het formulier; de API-sleutel zelf wordt nooit teruggegeven. */
export async function loadIntegrations() {
  const rows = await db.select().from(integrations);
  const read = <T,>(key: string): T | null => {
    const r = rows.find((x) => x.key === key);
    if (!r) return null;
    try {
      return JSON.parse(decrypt(r.configEncrypted)) as T;
    } catch {
      return null;
    }
  };
  const exact = read<ExactConfig>("exact");
  const taskovsky = read<TaskovskyConfig>("taskovsky");
  return {
    exact: exact ? { configured: true, apiUrl: exact.apiUrl, apiId: exact.apiId, hasKey: !!exact.apiKey } : { configured: false, apiUrl: "", apiId: "", hasKey: false },
    taskovsky: taskovsky ? { configured: !!taskovsky.addresses, addresses: taskovsky.addresses } : { configured: false, addresses: "" },
  };
}

export async function saveExact(input: Record<string, unknown>) {
  const user = await office();
  if (!user) return { ok: false as const };
  const apiUrl = text(input.apiUrl);
  const apiId = text(input.apiId);
  let apiKey = text(input.apiKey, 500);
  if (!/^https:\/\/[^\s]+$/.test(apiUrl) || !apiId) return { ok: false as const };
  if (!apiKey) {
    // leeg = bestaande sleutel behouden
    const [row] = await db.select().from(integrations).where(eq(integrations.key, "exact"));
    try {
      apiKey = row ? (JSON.parse(decrypt(row.configEncrypted)) as ExactConfig).apiKey : "";
    } catch {
      apiKey = "";
    }
    if (!apiKey) return { ok: false as const };
  }
  const configEncrypted = encrypt(JSON.stringify({ apiUrl, apiId, apiKey } satisfies ExactConfig));
  await db.insert(integrations).values({ key: "exact", configEncrypted, updatedBy: user.id }).onConflictDoUpdate({ target: integrations.key, set: { configEncrypted, updatedBy: user.id, updatedAt: new Date() } });
  await db.insert(auditLog).values({ userId: user.id, action: "integration.exact.save" });
  refresh();
  return { ok: true as const };
}

export async function saveTaskovsky(input: Record<string, unknown>) {
  const user = await office();
  if (!user) return { ok: false as const };
  const list = text(input.addresses, 600).split(/[\s,;]+/).filter(Boolean);
  if (list.some((a) => !/^[^\s@<>]+@tickets\.taskovsky\.com$/i.test(a))) return { ok: false as const };
  const configEncrypted = encrypt(JSON.stringify({ addresses: list.join("\n") } satisfies TaskovskyConfig));
  await db.insert(integrations).values({ key: "taskovsky", configEncrypted, updatedBy: user.id }).onConflictDoUpdate({ target: integrations.key, set: { configEncrypted, updatedBy: user.id, updatedAt: new Date() } });
  await db.insert(auditLog).values({ userId: user.id, action: "integration.taskovsky.save" });
  refresh();
  return { ok: true as const };
}

export async function listExtensionKeys() {
  const user = await office();
  if (!user) return [];
  const rows = await db.select().from(extensionKeys).orderBy(desc(extensionKeys.createdAt));
  return rows.map((r) => ({ id: r.id, name: r.name, createdAt: r.createdAt.toISOString(), lastUsedAt: r.lastUsedAt?.toISOString() ?? null, revoked: !!r.revokedAt }));
}

/** Maakt een sleutel voor één medewerker. De sleutel zelf wordt maar één keer getoond; hierna staat alleen de hash. */
export async function createExtensionKey(name: string) {
  const user = await office();
  const label = text(name, 80);
  if (!user || !label) return { ok: false as const };
  const key = `pdk_${randomBytes(24).toString("base64url")}`;
  await db.insert(extensionKeys).values({ userId: user.id, name: label, keyHash: hashApiKey(key) });
  await db.insert(auditLog).values({ userId: user.id, action: "extensionkey.create", meta: { name: label } });
  refresh();
  return { ok: true as const, key };
}

export async function revokeExtensionKey(id: string) {
  const user = await office();
  if (!user || !/^[0-9a-f-]{36}$/i.test(id)) return { ok: false as const };
  await db.update(extensionKeys).set({ revokedAt: new Date() }).where(eq(extensionKeys.id, id));
  await db.insert(auditLog).values({ userId: user.id, action: "extensionkey.revoke", meta: { id } });
  refresh();
  return { ok: true as const };
}
