"use server";

import { get } from "@vercel/blob";
import { ensureUser } from "@/lib/auth";
import { encrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { auditLog, zaken } from "@/lib/db/schema";
import { herkenBrief, leesVelden, maakBrief, type Doc, type Uitlezing } from "@/lib/zaak-ai";
import { soortById, velden } from "@/lib/zaken";
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/lib/upload";

type Page = { pathname: string; name: string; type: string };
const clean = (v: unknown, max = 300) => (typeof v === "string" ? v.trim().slice(0, max) : "");
const READABLE = ["application/pdf", "image/png", "image/jpeg"];

const validPages = (raw: unknown, userId: string): Page[] =>
  (Array.isArray(raw) ? raw : [])
    .slice(0, 8)
    .filter((f): f is Page => typeof f?.pathname === "string" && f.pathname.startsWith(`jaaropgaven/${userId}/`) && UPLOAD_TYPES.includes(f.type))
    .map((f) => ({ pathname: f.pathname, name: clean(f.name, 120), type: f.type }));

async function docs(pages: Page[]): Promise<Doc[] | null> {
  const out: Doc[] = [];
  for (const p of pages) {
    const blob = await get(p.pathname, { access: "private" });
    if (!blob || blob.statusCode !== 200) return null;
    const buf = Buffer.from(await new Response(blob.stream).arrayBuffer());
    if (buf.length > UPLOAD_MAX_BYTES) return null;
    out.push({ mediaType: p.type, data: buf.toString("base64") });
  }
  return out;
}

/** "Ik heb een brief gekregen": van wie is de brief en wat kan de klant doen. */
export async function bekijkBrief(input: { pages: Page[]; locale?: "pl" | "nl" }): Promise<{ ok: true; instantie: string; samenvatting: string; opties: string[]; teruggave: boolean; uit: Uitlezing } | { ok: false; readable?: boolean }> {
  const user = await ensureUser();
  if (!user) return { ok: false };
  const pages = validPages(input.pages, user.id);
  if (!pages.length) return { ok: false };
  if (!pages.every((p) => READABLE.includes(p.type))) return { ok: false, readable: false };
  try {
    const d = await docs(pages);
    if (!d) return { ok: false };
    const r = await herkenBrief(d, input.locale === "nl" ? "nl" : "pl");
    if (!r) return { ok: false };
    await db.insert(auditLog).values({ userId: user.id, action: "brief.herkennen", meta: { paginas: pages.length } });
    return { ok: true, ...r };
  } catch {
    return { ok: false };
  }
}

/** Velden van een gekozen zaak uit de geüploade documenten halen. */
export async function leesZaak(input: { soort: string; pages: Page[] }): Promise<{ ok: true; uit: Uitlezing; readable: boolean } | { ok: false }> {
  const user = await ensureUser();
  const s = soortById(input.soort);
  if (!user || !s) return { ok: false };
  const pages = validPages(input.pages, user.id);
  const lijst = velden(s);
  const leeg: Uitlezing = { velden: Object.fromEntries(lijst.map((v) => [v.key, ""])), onzeker: [], slecht: false };
  if (!pages.length || !pages.every((p) => READABLE.includes(p.type))) return { ok: true, uit: leeg, readable: !pages.length };
  try {
    const d = await docs(pages);
    if (!d) return { ok: false };
    const uit = await leesVelden(s, d);
    await db.insert(auditLog).values({ userId: user.id, action: "zaak.lezen", meta: { soort: s.id, paginas: pages.length } });
    return { ok: true, uit, readable: true };
  } catch {
    return { ok: true, uit: leeg, readable: false };
  }
}

/** Zaak opslaan: toestemming van de klant is verplicht; een brief wordt direct opgesteld. */
export async function saveZaak(input: {
  soort: string; velden: Record<string, string>; onzeker?: string[]; slecht?: boolean; termijnen?: number; eerste?: string;
  toestemming: { naam: string; akkoord: boolean }; pages?: Page[];
}): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await ensureUser();
  const s = soortById(input.soort);
  if (!user || !s) return { ok: false, error: "auth" };
  const naam = clean(input.toestemming?.naam, 120);
  if (!input.toestemming?.akkoord || naam.length < 2) return { ok: false, error: "toestemming" };
  const v = Object.fromEntries(velden(s).map((f) => [f.key, clean(input.velden?.[f.key])]));
  const pages = validPages(input.pages, user.id);
  const n = Math.max(2, Math.min(24, Math.round(Number(input.termijnen) || 6)));
  let brief: { content: string; warnings: string[] } | null = null;
  if (s.type === "brief") {
    try {
      brief = await maakBrief(s, v, n, clean(input.eerste, 12));
    } catch {
      return { ok: false, error: "brief" };
    }
    if (input.slecht || input.onzeker?.length) brief.warnings.unshift(`Slecht leesbaar document: controleer extra goed${input.onzeker?.length ? ` (twijfel bij: ${input.onzeker.map((k) => clean(k, 40)).join(", ")})` : ""}.`);
  }
  const [row] = await db
    .insert(zaken)
    .values({
      userId: user.id, soort: s.id, veldenEnc: encrypt(JSON.stringify(v)), onzeker: input.onzeker ?? [],
      brief: brief?.content ?? null, waarschuwingen: brief?.warnings ?? [], paginas: pages,
      toestemming: { naam, datum: new Date().toISOString(), instantie: s.instantie, soort: s.id },
    })
    .returning({ id: zaken.id });
  await db.insert(auditLog).values({ userId: user.id, action: "zaak.save", meta: { id: row.id, soort: s.id } });
  return { ok: true, id: row.id };
}
