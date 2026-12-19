"use server";

import { get } from "@vercel/blob";
import { ensureUser } from "@/lib/auth";
import { db } from "@/lib/db";
import { auditLog, regelingen } from "@/lib/db/schema";
import { canRead, draftLetter, extractAssessment, EMPTY_ASSESSMENT, type Assessment } from "@/lib/regeling";
import { plan, toCents } from "@/lib/termijnen";
import { UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/lib/upload";

const clean = (v: unknown, max = 200) => (typeof v === "string" ? v.trim().slice(0, max) : "");

/** Leest de geüploade aanslag uit (alleen eigen bestand). Lukt dat niet, dan blijven de velden leeg om zelf in te vullen. */
type Page = { pathname: string; name: string; type: string };
const validPages = (raw: unknown, userId: string): Page[] =>
  (Array.isArray(raw) ? raw : [])
    .slice(0, 8)
    .filter((f): f is Page => typeof f?.pathname === "string" && f.pathname.startsWith(`jaaropgaven/${userId}/`) && UPLOAD_TYPES.includes(f.type))
    .map((f) => ({ pathname: f.pathname, name: clean(f.name, 120), type: f.type }));

/** Leest alle pagina's van de aanslag in één keer uit (alleen eigen bestanden). Lukt dat niet, dan blijven de velden leeg om zelf in te vullen. */
export async function leesAanslag(input: { pages: Page[] }): Promise<{ ok: true; assessment: Assessment; demo: boolean; readable: boolean; onzeker: string[]; slecht: boolean; teruggave: boolean } | { ok: false }> {
  const user = await ensureUser();
  if (!user) return { ok: false };
  const pages = validPages(input.pages, user.id);
  if (!pages.length) return { ok: false };
  const empty = { ok: true as const, assessment: EMPTY_ASSESSMENT, demo: false, readable: false, onzeker: [], slecht: false, teruggave: false };
  if (!pages.every((p) => canRead(p.type))) return empty;
  try {
    const docs: { mediaType: string; data: string }[] = [];
    for (const p of pages) {
      const blob = await get(p.pathname, { access: "private" });
      if (!blob || blob.statusCode !== 200) return { ok: false };
      const buf = Buffer.from(await new Response(blob.stream).arrayBuffer());
      if (buf.length > UPLOAD_MAX_BYTES) return { ok: false };
      docs.push({ mediaType: p.type, data: buf.toString("base64") });
    }
    const r = await extractAssessment(docs);
    await db.insert(auditLog).values({ userId: user.id, action: "aanslag.lezen", meta: { paginas: pages.length } });
    return { ok: true, ...r, readable: true };
  } catch {
    return empty;
  }
}

/** Slaat het verzoek op: termijnen worden in code berekend, de brief komt uit het sjabloon. */
export async function saveRegeling(input: { assessment: Assessment; termijnen: number; eerste: string; onzeker?: string[]; slecht?: boolean; pages?: Page[] }): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
  const user = await ensureUser();
  if (!user) return { ok: false, error: "auth" };
  const a = { ...EMPTY_ASSESSMENT };
  for (const k of Object.keys(a) as (keyof Assessment)[]) a[k] = clean(input.assessment?.[k]);
  const n = Math.round(Number(input.termijnen));
  const cents = toCents(a.bedrag);
  if (!cents || !(n >= 2 && n <= 24)) return { ok: false, error: "invalid" };
  const eerste = clean(input.eerste, 12);
  const p = plan(a.bedrag, String(n), eerste || undefined);
  let brief: { content: string; warnings: string[] };
  try {
    brief = await draftLetter(a, p);
    if (input.slecht || input.onzeker?.length) brief.warnings.unshift(`Slecht leesbaar document: controleer extra goed${input.onzeker?.length ? ` (twijfel bij: ${input.onzeker.map((k) => clean(k, 40)).join(", ")})` : ""}.`);
  } catch {
    return { ok: false, error: "brief" };
  }
  const pages = validPages(input.pages, user.id);
  const f = pages[0];
  const [row] = await db
    .insert(regelingen)
    .values({
      userId: user.id, soort: a.belastingsoort || "Belastingdienst", bedrag: Math.round(cents / 100), termijnen: n, referentie: a.aanslagnummer.slice(0, 80) || null,
      aanslag: a, eersteTermijn: eerste || null, brief: brief.content, waarschuwingen: brief.warnings,
      fileKey: f?.pathname ?? null, bestandsnaam: f?.name ?? null, contentType: f?.type ?? null, paginas: pages, status: "controle",
    })
    .returning({ id: regelingen.id });
  await db.insert(auditLog).values({ userId: user.id, action: "regeling.save", meta: { id: row.id } });
  return { ok: true, id: row.id };
}
