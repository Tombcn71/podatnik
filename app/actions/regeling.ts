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
export async function leesAanslag(input: { pathname: string; type: string }): Promise<{ ok: true; assessment: Assessment; demo: boolean; readable: boolean; onzeker: string[]; slecht: boolean } | { ok: false }> {
  const user = await ensureUser();
  if (!user || !input.pathname.startsWith(`jaaropgaven/${user.id}/`) || !UPLOAD_TYPES.includes(input.type)) return { ok: false };
  if (!canRead(input.type)) return { ok: true, assessment: EMPTY_ASSESSMENT, demo: false, readable: false, onzeker: [], slecht: false };
  try {
    const blob = await get(input.pathname, { access: "private" });
    if (!blob || blob.statusCode !== 200) return { ok: false };
    const buf = Buffer.from(await new Response(blob.stream).arrayBuffer());
    if (buf.length > UPLOAD_MAX_BYTES) return { ok: false };
    const r = await extractAssessment({ mediaType: input.type, data: buf.toString("base64") });
    await db.insert(auditLog).values({ userId: user.id, action: "aanslag.lezen" });
    return { ok: true, ...r, readable: true };
  } catch {
    return { ok: true, assessment: EMPTY_ASSESSMENT, demo: false, readable: false, onzeker: [], slecht: false };
  }
}

/** Slaat het verzoek op: termijnen worden in code berekend, de brief komt uit het sjabloon. */
export async function saveRegeling(input: { assessment: Assessment; termijnen: number; eerste: string; onzeker?: string[]; slecht?: boolean; file?: { pathname: string; name: string; type: string } }): Promise<{ ok: true; id: string } | { ok: false; error: string }> {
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
  const f = input.file;
  const own = f && f.pathname.startsWith(`jaaropgaven/${user.id}/`) && UPLOAD_TYPES.includes(f.type);
  const [row] = await db
    .insert(regelingen)
    .values({
      userId: user.id, soort: a.belastingsoort || "Belastingdienst", bedrag: Math.round(cents / 100), termijnen: n, referentie: a.aanslagnummer.slice(0, 80) || null,
      aanslag: a, eersteTermijn: eerste || null, brief: brief.content, waarschuwingen: brief.warnings,
      fileKey: own ? f.pathname : null, bestandsnaam: own ? clean(f.name, 120) : null, contentType: own ? f.type : null, status: "controle",
    })
    .returning({ id: regelingen.id });
  await db.insert(auditLog).values({ userId: user.id, action: "regeling.save", meta: { id: row.id } });
  return { ok: true, id: row.id };
}
