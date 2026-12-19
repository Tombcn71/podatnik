import "server-only";
import Anthropic from "@anthropic-ai/sdk";
import { INSTANTIE_NAAM, INSTANTIES, SOORTEN, soortById, velden, type Soort } from "@/lib/zaken";
import { eur, plan, toCents, type Plan } from "@/lib/termijnen";

const MODEL = "claude-haiku-5-5";
export const aiEnabled = () => Boolean(process.env.ANTHROPIC_API_KEY);

export type Doc = { mediaType: string; data: string };
export type Uitlezing = { velden: Record<string, string>; onzeker: string[]; slecht: boolean };

const blocks = (docs: Doc[]): Anthropic.ContentBlockParam[] =>
  docs.map((d) =>
    d.mediaType === "application/pdf"
      ? { type: "document", source: { type: "base64", media_type: "application/pdf", data: d.data } }
      : { type: "image", source: { type: "base64", media_type: d.mediaType as "image/png" | "image/jpeg", data: d.data } },
  );

const ask = async (docs: Doc[], text: string, max = 1800) => {
  const r = await new Anthropic().messages.create({ model: MODEL, max_tokens: max, thinking: { type: "disabled" }, messages: [{ role: "user", content: [...blocks(docs), { type: "text", text }] }] });
  return r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("");
};
const json = (t: string) => {
  try {
    return JSON.parse(t.slice(t.indexOf("{"), t.lastIndexOf("}") + 1)) as Record<string, unknown>;
  } catch {
    return {};
  }
};
const str = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 300) : "");

/** Leest de velden van een zaak uit de documenten. Laat leeg wat er niet staat. */
export async function leesVelden(soort: Soort, docs: Doc[]): Promise<Uitlezing> {
  const lijst = velden(soort);
  const leeg: Uitlezing = { velden: Object.fromEntries(lijst.map((v) => [v.key, ""])), onzeker: [], slecht: false };
  if (!aiEnabled() || !docs.length) return leeg;
  const o = json(
    await ask(
      docs,
      `Dit zijn de pagina's of bestanden die bij één zaak horen (${soort.titel.nl} bij ${INSTANTIE_NAAM[soort.instantie].nl}). Geef ALLEEN een JSON-object terug met exact deze sleutels (allemaal tekst): ${lijst.map((v) => `${v.key} (${v.nl})`).join(", ")}, ` +
        `"leesbaarheid" ("goed", "matig" of "slecht") en "onzeker" (lijst met sleutels van velden waarvan je het niet zeker weet). Datums als DD-MM-JJJJ, bedragen als "€ 1.234,56", BSN als 9 cijfers. Laat een veld leeg ("") als het niet in de documenten staat; verzin niets.`,
    ),
  );
  const out = Object.fromEntries(lijst.map((v) => [v.key, str(o[v.key])]));
  const onzeker = (Array.isArray(o.onzeker) ? o.onzeker : []).filter((k): k is string => typeof k === "string" && k in out);
  return { velden: out, onzeker, slecht: o.leesbaarheid === "matig" || o.leesbaarheid === "slecht" };
}

/** "Ik heb een brief gekregen": herkent van wie de brief is en wat de klant ermee kan doen. */
export async function herkenBrief(docs: Doc[], taal: "pl" | "nl" = "nl"): Promise<{ instantie: string; samenvatting: string; opties: string[]; teruggave: boolean; uit: Uitlezing } | null> {
  if (!aiEnabled() || !docs.length) return null;
  const opties = SOORTEN.filter((s) => s.type === "brief" || s.link).map((s) => `${s.id} = ${s.titel.nl} (${INSTANTIE_NAAM[s.instantie].nl})`).join("\n");
  const sleutels = ["naam", "adres", "postcode_plaats", "kenmerk", "datum_brief", "bedrag", "uiterste_datum", "antwoordadres", "onderwerp"];
  const o = json(
    await ask(
      docs,
      `Dit is een brief die een klant heeft ontvangen. Geef ALLEEN een JSON-object terug met: "instantie" (een van ${INSTANTIES.join(", ")}, of "onbekend"), ` +
        `"samenvatting" (één of twee korte, eenvoudige zinnen in het ${taal === "pl" ? "Pools" : "Nederlands"}: van wie is de brief, waar gaat hij over en wat wordt gevraagd), "teruggave" ("ja" als de klant geld TERUGKRIJGT of mag ontvangen, "nee" als de klant moet betalen of het over iets anders gaat: kijk goed naar woorden als "te ontvangen", "teruggaaf", "te betalen", "bijbetalen"), "opties" (lijst met de id's uit de lijst hieronder die de klant redelijkerwijs kan kiezen, de meest passende eerst; leeg als niets past), ` +
        `"leesbaarheid" ("goed", "matig", "slecht"), "onzeker" (sleutels van velden waarvan je het niet zeker weet), en deze velden (tekst, leeg als het er niet staat): ${sleutels.join(", ")}. ` +
        `naam/adres/postcode_plaats: de geadresseerde. bedrag als "€ 1.234,56". Datums als DD-MM-JJJJ. Verzin niets.\n\nMogelijke acties:\n${opties}`,
    ),
  );
  const ids = (Array.isArray(o.opties) ? o.opties : []).filter((x): x is string => typeof x === "string" && !!soortById(x));
  const velds = Object.fromEntries(sleutels.map((k) => [k, str(o[k])]));
  const onzeker = (Array.isArray(o.onzeker) ? o.onzeker : []).filter((k): k is string => typeof k === "string" && k in velds);
  return { instantie: str(o.instantie), samenvatting: str(o.samenvatting), opties: ids, teruggave: o.teruggave === "ja", uit: { velden: velds, onzeker, slecht: o.leesbaarheid === "matig" || o.leesbaarheid === "slecht" } };
}

/** Controle in code: kenmerk en alle bedragen staan in de brief, en er staat geen ander bedrag in. */
export function controleBrief(tekst: string, v: Record<string, string>, p: Plan | null): string[] {
  const w: string[] = [];
  const flat = tekst.replace(/\s+/g, " ");
  if (v.kenmerk && !flat.includes(v.kenmerk)) w.push(`Kenmerk ${v.kenmerk} staat niet in de brief.`);
  const toegestaan = new Set<number>(p?.amounts ?? []);
  if (v.bedrag) toegestaan.add(toCents(v.bedrag));
  const gevonden = new Set([...flat.matchAll(/€\s?([\d.]+,\d{2})/g)].map((m) => toCents(m[1])));
  for (const c of toegestaan) if (c && !gevonden.has(c)) w.push(`Bedrag ${eur(c)} staat niet in de brief.`);
  for (const c of gevonden) if (!toegestaan.has(c)) w.push(`Onbekend bedrag ${eur(c)} in de brief: controleer dit.`);
  return w;
}

/** Brief opstellen uit de instructie van de soort (zoals een sjabloon in Taskovsky). Op naam van de klant. */
export async function maakBrief(soort: Soort, v: Record<string, string>, termijnen: number, eerste: string): Promise<{ content: string; warnings: string[] }> {
  const p = soort.termijnen ? plan(v.bedrag, String(termijnen), eerste || undefined) : null;
  if (!aiEnabled()) {
    const content = `${v.naam || "[naam]"}\n${v.adres || "[adres]"}\n${v.postcode_plaats || "[postcode en plaats]"}\n\n${v.antwoordadres || INSTANTIE_NAAM[soort.instantie].adres}\n\n[datum]\n\nBetreft: ${soort.titel.nl}\nKenmerk: ${v.kenmerk || "[kenmerk]"}\n\nGeachte heer/mevrouw,\n\n[brief]\n\nMet vriendelijke groet,\n\n${v.naam || "[naam]"}`;
    return { content, warnings: controleBrief(content, v, p) };
  }
  const feiten = [
    `Afzender (de klant): ${v.naam}, ${v.adres}, ${v.postcode_plaats}`,
    `Geadresseerde: ${v.antwoordadres || INSTANTIE_NAAM[soort.instantie].adres}`,
    v.kenmerk && `Kenmerk: ${v.kenmerk}`,
    v.datum_brief && `Datum van de brief of het besluit: ${v.datum_brief}`,
    v.bedrag && `Bedrag: ${v.bedrag}`,
    v.uiterste_datum && `Uiterste datum: ${v.uiterste_datum}`,
    v.onderwerp && `Waar het over gaat: ${v.onderwerp}`,
    p?.text,
    `Ondertekening: door de klant zelf (${v.naam})`,
  ].filter(Boolean).join("\n");
  const r = await new Anthropic().messages.create({
    model: MODEL,
    max_tokens: 3000,
    thinking: { type: "disabled" },
    system:
      "Je stelt formele brieven aan Nederlandse instanties op voor een particulier. De brief staat volledig op naam van de klant: de klant is de afzender, schrijft in de ik-vorm en ondertekent zelf. Noem het kantoor niet. " +
      "Schrijf in correct, zakelijk Nederlands. Neem geen geslacht aan. Gebruik uitsluitend de aangeleverde gegevens; verzin geen bedragen, nummers of datums en reken zelf niets uit: neem berekende bedragen letterlijk over. " +
      "Ontbreekt een gegeven, zet dan een duidelijke plaatshouder tussen vierkante haken, bijv. [kenmerk]. " +
      "Geef alleen de brief terug als platte tekst: afzender, datum (plaatshouder [datum]), geadresseerde, betreft-regel, aanhef, inhoud, afsluiting en ondertekening. Geen uitleg vooraf of achteraf.",
    messages: [{ role: "user", content: `Soort brief: ${soort.titel.nl}\n\nInstructies van het kantoor voor dit sjabloon:\n${soort.instructies}\n\nGegevens:\n${feiten}` }],
  });
  const content = r.content.filter((b): b is Anthropic.TextBlock => b.type === "text").map((b) => b.text).join("\n").trim();
  if (!content) throw new Error("Lege brief");
  return { content, warnings: controleBrief(content, v, p) };
}
