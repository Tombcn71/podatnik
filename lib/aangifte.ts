import "server-only";
import Anthropic from "@anthropic-ai/sdk";

/** Velden die uit een jaaropgaaf of aanslag worden gelezen, ingedeeld zoals het klantscherm in Fiscaal Gemak. */
export const SECTIES = [
  { id: "algemeen", velden: ["bsn", "naam", "geboortedatum"] },
  { id: "adres", velden: ["straat_huisnummer", "postcode_plaats"] },
  { id: "inkomen", velden: ["werkgever", "periode", "loon", "loonheffing"] },
  { id: "aanslag", velden: ["aanslagnummer", "belastingjaar", "bedrag"] },
] as const;

export const VELDEN = SECTIES.flatMap((s) => s.velden);
export type Veld = (typeof VELDEN)[number];
export type Velden = Record<Veld, string>;
export const LEEG = Object.fromEntries(VELDEN.map((k) => [k, ""])) as Velden;

export const clean = (raw: unknown): Velden => {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  return Object.fromEntries(VELDEN.map((k) => [k, typeof o[k] === "string" ? (o[k] as string).trim().slice(0, 200) : ""])) as Velden;
};

export type Uitlezing = { velden: Velden; onzeker: Veld[]; leesbaarheid: "goed" | "matig" | "slecht" };
export const LEEG_UITLEZING: Uitlezing = { velden: LEEG, onzeker: [], leesbaarheid: "goed" };

/** Elfproef op het BSN: een misgelezen cijfer valt hier bijna altijd door. */
export const bsnKlopt = (v: string) => {
  if (!/^\d{9}$/.test(v)) return false;
  const d = v.split("").map(Number);
  return (d.slice(0, 8).reduce((s, n, i) => s + n * (9 - i), 0) - d[8]) % 11 === 0;
};

export const cleanUitlezing = (raw: unknown): Uitlezing => {
  const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const heeftVelden = o.velden && typeof o.velden === "object";
  const velden = clean(heeftVelden ? o.velden : raw);
  const onzeker = (Array.isArray(o.onzeker) ? o.onzeker : []).filter((k): k is Veld => (VELDEN as readonly string[]).includes(k as string));
  if (velden.bsn && !bsnKlopt(velden.bsn) && !onzeker.includes("bsn")) onzeker.push("bsn");
  const l = o.leesbaarheid === "matig" || o.leesbaarheid === "slecht" ? o.leesbaarheid : "goed";
  return { velden, onzeker, leesbaarheid: l };
};

export const canRead = (type: string) => ["application/pdf", "image/png", "image/jpeg"].includes(type);

export async function leesDocument(docs: { mediaType: string; data: string }[]): Promise<Uitlezing> {
  if (!process.env.ANTHROPIC_API_KEY) return LEEG_UITLEZING;
  const files: Anthropic.ContentBlockParam[] = docs.map((doc) =>
    doc.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: doc.data } }
      : { type: "image", source: { type: "base64", media_type: doc.mediaType as "image/png" | "image/jpeg", data: doc.data } },
  );
  const r = await new Anthropic().messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 1500,
    messages: [{
      role: "user",
      content: [...files, {
        type: "text",
        text:
          "Dit zijn de pagina's of bestanden van een jaaropgaaf en/of een aanslag inkomstenbelasting. Combineer ze tot één stel gegevens. Geef ALLEEN een JSON-object terug met exact deze sleutels (allemaal tekst): " + VELDEN.join(", ") +
          ". bsn: 9 cijfers. naam: voorletters en achternaam. geboortedatum als DD-MM-JJJJ. straat_huisnummer en postcode_plaats: het adres van de belastingplichtige. werkgever, periode, loon en loonheffing: uit een jaaropgaaf (bedragen als \"€ 1.234,56\"). aanslagnummer, belastingjaar en bedrag (het eindbedrag: te betalen of te ontvangen): uit een aanslag. " +
          "Laat een veld leeg (\"\") als het niet in het document staat; verzin niets. Voeg daarnaast twee sleutels toe: \"leesbaarheid\" (\"goed\", \"matig\" of \"slecht\": hoe scherp en leesbaar is het document) en \"onzeker\" (een lijst met sleutels van velden waarvan je het niet zeker weet, bijvoorbeeld omdat cijfers vaag zijn).",
      }],
    }],
  });
  const text = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("");
  try {
    const o = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)) as Record<string, unknown>;
    return cleanUitlezing({ velden: o, onzeker: o.onzeker, leesbaarheid: o.leesbaarheid });
  } catch {
    return LEEG_UITLEZING;
  }
}
