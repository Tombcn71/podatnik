import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { eur, toCents, type Plan } from "@/lib/termijnen";

/** Zelfde aanpak als Taskovsky: uitlezen en brief via AI, termijnen en controle in code. */
const MODEL = "claude-haiku-5-5";

export type Assessment = {
  aanslagnummer: string;
  belastingsoort: string;
  belastingjaar: string;
  bedrag: string;
  dagtekening: string;
  uiterste_betaaldatum: string;
  naam_op_aanslag: string;
  adres_op_aanslag: string;
  postcode_plaats_op_aanslag: string;
  antwoordadres: string;
};

export const EMPTY_ASSESSMENT: Assessment = {
  aanslagnummer: "", belastingsoort: "", belastingjaar: "", bedrag: "", dagtekening: "", uiterste_betaaldatum: "",
  naam_op_aanslag: "", adres_op_aanslag: "", postcode_plaats_op_aanslag: "", antwoordadres: "",
};

export const DEMO_ASSESSMENT: Assessment = {
  aanslagnummer: "1234.56.789.H.01", belastingsoort: "Inkomstenbelasting", belastingjaar: "2025", bedrag: "€ 4.850,00",
  dagtekening: "15-11-2026", uiterste_betaaldatum: "31-12-2026", naam_op_aanslag: "M. Kowalski",
  adres_op_aanslag: "Voorbeeldstraat 1", postcode_plaats_op_aanslag: "1234 AB Voorbeeld",
  antwoordadres: "Belastingdienst, Postbus 100, 6400 AC Heerlen",
};

/** Instructie van het sjabloon (overgenomen uit Taskovsky). */
export const TEMPLATE_NAME = "Verzoek betalingsregeling";
export const TEMPLATE_INSTRUCTIONS =
  "Verzoek aan de Belastingdienst om de aanslag in maandelijkse termijnen te mogen betalen. Noem het aanslagnummer, het bedrag en de uiterste betaaldatum. Stel het gevraagde aantal maandelijkse termijnen voor met het bedrag per termijn en de datum van de eerste en de laatste termijn; neem de berekende bedragen en datums letterlijk over. Geef een korte, zakelijke toelichting op de reden (liquiditeit). Verzoek om schriftelijke bevestiging.";

export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

const READABLE = ["application/pdf", "image/png", "image/jpeg"];
export const canRead = (type: string) => READABLE.includes(type);

export async function extractAssessment(docs: { mediaType: string; data: string }[]): Promise<{ assessment: Assessment; demo: boolean; onzeker: string[]; slecht: boolean; teruggave: boolean }> {
  if (!aiEnabled()) return { assessment: DEMO_ASSESSMENT, demo: true, onzeker: [], slecht: false, teruggave: false };
  const files: Anthropic.ContentBlockParam[] = docs.map((doc) =>
    doc.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: doc.data } }
      : { type: "image", source: { type: "base64", media_type: doc.mediaType as "image/png" | "image/jpeg", data: doc.data } },
  );
  const r = await new Anthropic().messages.create({
    model: MODEL,
    max_tokens: 1500,
    thinking: { type: "disabled" },
    messages: [{
      role: "user",
      content: [...files, {
        type: "text",
        text:
          "Dit zijn de pagina's van één document van de Nederlandse Belastingdienst (meestal een aanslag). Geef ALLEEN een JSON-object terug met exact deze sleutels (allemaal tekst): " +
          Object.keys(EMPTY_ASSESSMENT).join(", ") +
          ". bedrag als \"€ 1.234,56\" (het te betalen eindbedrag). Datums als DD-MM-JJJJ. naam/adres/postcode_plaats_op_aanslag: de geadresseerde bovenaan. antwoordadres: het adres van het belastingkantoor, op één regel. Laat een veld leeg (\"\") als het niet in het document staat; verzin niets. Voeg drie sleutels toe: \"teruggave\" (\"ja\" als het eindbedrag te ontvangen is of een teruggave, \"nee\" als er betaald moet worden), \"leesbaarheid\" (\"goed\", \"matig\" of \"slecht\") en \"onzeker\" (lijst met sleutels van velden waarvan je het niet zeker weet).",
      }],
    }],
  });
  const text = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("");
  const json = text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1);
  try {
    const parsed = JSON.parse(json) as Record<string, unknown>;
    const out = { ...EMPTY_ASSESSMENT };
    for (const k of Object.keys(out) as (keyof Assessment)[]) out[k] = typeof parsed[k] === "string" ? (parsed[k] as string).slice(0, 200) : "";
    const onzeker = (Array.isArray(parsed.onzeker) ? parsed.onzeker : []).filter((k): k is string => typeof k === "string" && k in out);
    return { assessment: out, demo: false, onzeker, slecht: parsed.leesbaarheid === "slecht" || parsed.leesbaarheid === "matig", teruggave: parsed.teruggave === "ja" };
  } catch {
    return { assessment: EMPTY_ASSESSMENT, demo: false, onzeker: [], slecht: false, teruggave: false };
  }
}

/** Controleert in code of alle berekende bedragen en het aanslagnummer in de brief staan, en er geen ander bedrag in staat. */
export function checkLetter(text: string, a: Assessment, p: Plan | null): string[] {
  const warnings: string[] = [];
  const flat = text.replace(/\s+/g, " ");
  if (a.aanslagnummer && !flat.includes(a.aanslagnummer)) warnings.push(`Aanslagnummer ${a.aanslagnummer} staat niet in de brief.`);
  const allowed = new Set<number>(p?.amounts ?? []);
  if (a.bedrag) allowed.add(toCents(a.bedrag));
  const found = new Set([...flat.matchAll(/€\s?([\d.]+,\d{2})/g)].map((m) => toCents(m[1])));
  for (const c of allowed) if (c && !found.has(c)) warnings.push(`Bedrag ${eur(c)} staat niet in de brief.`);
  for (const c of found) if (!allowed.has(c)) warnings.push(`Onbekend bedrag ${eur(c)} in de brief: controleer dit.`);
  return warnings;
}

function demoLetter(a: Assessment, p: Plan | null) {
  return `${a.naam_op_aanslag || "[naam]"}
${a.adres_op_aanslag || "[adres]"}
${a.postcode_plaats_op_aanslag || "[postcode en plaats]"}

${a.antwoordadres || "Belastingdienst"}

[datum]

Betreft: ${TEMPLATE_NAME}
Aanslagnummer: ${a.aanslagnummer || "[aanslagnummer]"}

Geachte heer/mevrouw,

Hierbij verzoek ik u om de aanslag ${a.belastingsoort} ${a.belastingjaar} van ${a.bedrag || "[bedrag]"}, met als uiterste betaaldatum ${a.uiterste_betaaldatum || "[datum]"}, in termijnen te mogen betalen.

${p ? p.text.replace("Betalingsregeling (berekend): ", "Ik stel voor: ") + "." : "[Voorstel termijnen]"}

[Toelichting op de financiële situatie]

Ik verzoek u vriendelijk dit verzoek in behandeling te nemen en mij schriftelijk te informeren over uw besluit.

Met vriendelijke groet,

${a.naam_op_aanslag || "[naam]"}`;
}

export async function draftLetter(a: Assessment, p: Plan | null): Promise<{ content: string; warnings: string[] }> {
  if (!aiEnabled()) {
    const content = demoLetter(a, p);
    return { content, warnings: checkLetter(content, a, p) };
  }
  const facts = [
    `Afzender (belastingplichtige): ${a.naam_op_aanslag}, ${a.adres_op_aanslag}, ${a.postcode_plaats_op_aanslag}`,
    a.antwoordadres && `Geadresseerde (antwoordadres Belastingdienst): ${a.antwoordadres}`,
    `Aanslagnummer: ${a.aanslagnummer}`,
    `Belastingsoort: ${a.belastingsoort} ${a.belastingjaar}`,
    `Bedrag: ${a.bedrag}`,
    `Dagtekening: ${a.dagtekening}`,
    `Uiterste betaaldatum: ${a.uiterste_betaaldatum}`,
    p?.text,
    `Ondertekening: door de afzender zelf (${a.naam_op_aanslag})`,
  ].filter(Boolean).join("\n");
  const r = await new Anthropic().messages.create({
    model: MODEL,
    max_tokens: 3000,
    thinking: { type: "disabled" },
    system:
      "Je stelt formele brieven aan de Belastingdienst op voor een particulier. De brief staat volledig op naam van de klant: de klant is de afzender, schrijft in de ik-vorm en ondertekent zelf. Noem het kantoor niet. " +
      "Schrijf in correct, zakelijk Nederlands. Neem geen geslacht aan. Gebruik uitsluitend de aangeleverde gegevens; verzin geen bedragen, nummers of datums en reken zelf niets uit: neem berekende bedragen letterlijk over. " +
      "Ontbreekt een gegeven, zet dan een duidelijke plaatshouder tussen vierkante haken, bijv. [aanslagnummer]. " +
      "Geef alleen de brief terug als platte tekst: afzender, datum (plaatshouder [datum]), geadresseerde, betreft-regel, aanhef, inhoud, afsluiting en ondertekening. Geen uitleg vooraf of achteraf.",
    messages: [{ role: "user", content: `Soort brief: ${TEMPLATE_NAME}\n\nInstructies van het kantoor voor dit sjabloon:\n${TEMPLATE_INSTRUCTIONS}\n\nGegevens:\n${facts}` }],
  });
  const content = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
  if (!content) throw new Error("Lege brief");
  return { content, warnings: checkLetter(content, a, p) };
}
