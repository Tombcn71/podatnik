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

export const canRead = (type: string) => ["application/pdf", "image/png", "image/jpeg"].includes(type);

export async function leesDocument(doc: { mediaType: string; data: string }): Promise<Velden> {
  if (!process.env.ANTHROPIC_API_KEY) return LEEG;
  const file: Anthropic.ContentBlockParam =
    doc.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: doc.data } }
      : { type: "image", source: { type: "base64", media_type: doc.mediaType as "image/png" | "image/jpeg", data: doc.data } };
  const r = await new Anthropic().messages.create({
    model: "claude-haiku-5-5",
    max_tokens: 1500,
    messages: [{
      role: "user",
      content: [file, {
        type: "text",
        text:
          "Dit is een jaaropgaaf of een aanslag inkomstenbelasting van de Belastingdienst. Geef ALLEEN een JSON-object terug met exact deze sleutels (allemaal tekst): " + VELDEN.join(", ") +
          ". bsn: 9 cijfers. naam: voorletters en achternaam. geboortedatum als DD-MM-JJJJ. straat_huisnummer en postcode_plaats: het adres van de belastingplichtige. werkgever, periode, loon en loonheffing: uit een jaaropgaaf (bedragen als \"€ 1.234,56\"). aanslagnummer, belastingjaar en bedrag (het eindbedrag: te betalen of te ontvangen): uit een aanslag. " +
          "Laat een veld leeg (\"\") als het niet in het document staat; verzin niets.",
      }],
    }],
  });
  const text = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("");
  try {
    return clean(JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1)));
  } catch {
    return LEEG;
  }
}
