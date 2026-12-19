/**
 * Catalogus van alle zaken (het "loket"): per instantie wat de klant kan regelen.
 * Eén motor voor alles: documenten uploaden, uitlezen, controleren, goedkeuren, afhandelen.
 * Een nieuwe zaak toevoegen = hier een regel erbij (en eventueel de instructie voor de brief).
 */
export type Instantie = "belastingdienst" | "toeslagen" | "uwv" | "svb" | "gemeente";
export const INSTANTIES: Instantie[] = ["belastingdienst", "toeslagen", "uwv", "svb", "gemeente"];

export const INSTANTIE_NAAM: Record<Instantie, { pl: string; nl: string; adres: string }> = {
  belastingdienst: { pl: "Urząd Skarbowy (Belastingdienst)", nl: "Belastingdienst", adres: "Belastingdienst" },
  toeslagen: { pl: "Dodatki (Dienst Toeslagen)", nl: "Dienst Toeslagen", adres: "Dienst Toeslagen" },
  uwv: { pl: "Zasiłki (UWV)", nl: "UWV", adres: "UWV" },
  svb: { pl: "Zasiłek rodzinny i emerytura (SVB)", nl: "SVB", adres: "Sociale Verzekeringsbank" },
  gemeente: { pl: "Gmina (gemeente)", nl: "Gemeente", adres: "Gemeente" },
};

export type Veldsoort = { key: string; pl: string; nl: string };
type Tekst = { pl: string; nl: string };

export type Soort = {
  id: string; // bijv. "toeslagen.bezwaar"
  instantie: Instantie;
  /** brief = er wordt een brief opgesteld; aanvraag = gegevens verzamelen die de boekhouder invoert bij de instantie */
  type: "brief" | "aanvraag";
  titel: Tekst;
  uitleg: Tekst;
  /** Alleen bij brief: instructie aan de AI (zoals een sjabloon in Taskovsky). */
  instructies?: string;
  /** Betalingsregeling: termijnen worden in code berekend. */
  termijnen?: boolean;
  /** Alleen bij aanvraag: extra velden naast de persoonsgegevens. */
  velden?: Veldsoort[];
  /** Bestaande eigen flow (aangifte, betalingsregeling bij de Belastingdienst). */
  link?: string;
};

const BEZWAAR = (wat: string) =>
  `Bezwaarschrift tegen een besluit van ${wat}. Noem het kenmerk, de datum van het besluit en waar het over gaat. Vermeld duidelijk "Bezwaarschrift" en dat bezwaar wordt gemaakt binnen de termijn van zes weken. Neem de opgegeven gronden op; ontbreken die, verzoek dan om een pro-forma bezwaar met aanvulling van de gronden binnen een redelijke termijn.`;
const REGELING = (wat: string) =>
  `Verzoek aan ${wat} om het verschuldigde bedrag in maandelijkse termijnen te mogen betalen. Noem het kenmerk, het bedrag en de uiterste betaaldatum. Stel het gevraagde aantal maandelijkse termijnen voor met het bedrag per termijn en de datum van de eerste en de laatste termijn; neem de berekende bedragen en datums letterlijk over. Geef een korte, zakelijke toelichting op de reden (liquiditeit). Verzoek om schriftelijke bevestiging.`;

export const SOORTEN: Soort[] = [
  { id: "belastingdienst.aangifte", instantie: "belastingdienst", type: "aanvraag", titel: { pl: "Zeznanie podatkowe online", nl: "Belastingaangifte" }, uitleg: { pl: "Zwrot podatku: wgraj jaaropgaaf", nl: "Teruggave: upload de jaaropgaaf" }, link: "/tax" },
  { id: "belastingdienst.betalingsregeling", instantie: "belastingdienst", type: "brief", titel: { pl: "Rozłożenie podatku na raty", nl: "Betalingsregeling" }, uitleg: { pl: "Wgraj decyzję z kwotą do zapłaty", nl: "Upload de aanslag met een bedrag om te betalen" }, link: "/debt" },
  { id: "belastingdienst.bezwaar", instantie: "belastingdienst", type: "brief", titel: { pl: "Sprzeciw (bezwaar)", nl: "Bezwaar" }, uitleg: { pl: "Nie zgadzasz się z decyzją", nl: "Je bent het niet eens met de aanslag" }, instructies: BEZWAAR("de Belastingdienst") },
  { id: "belastingdienst.uitstel", instantie: "belastingdienst", type: "brief", titel: { pl: "Odroczenie płatności", nl: "Uitstel van betaling" }, uitleg: { pl: "Potrzebujesz więcej czasu na zapłatę", nl: "Je hebt meer tijd nodig om te betalen" }, instructies: "Verzoek aan de Belastingdienst om uitstel van betaling van de aanslag. Noem het kenmerk, het bedrag en de uiterste betaaldatum. Geef de reden voor het uitstel en de gewenste nieuwe betaaldatum. Vermeld dat de aanvrager bereid is aanvullende informatie te verstrekken." },

  { id: "toeslagen.betalingsregeling", instantie: "toeslagen", type: "brief", titel: { pl: "Raty zwrotu dodatku", nl: "Terugbetalen in termijnen" }, uitleg: { pl: "Musisz zwrócić dodatek: wgraj list", nl: "Je moet toeslag terugbetalen: upload de brief" }, termijnen: true, instructies: REGELING("de Dienst Toeslagen") },
  { id: "toeslagen.bezwaar", instantie: "toeslagen", type: "brief", titel: { pl: "Sprzeciw (bezwaar)", nl: "Bezwaar" }, uitleg: { pl: "Nie zgadzasz się z decyzją o dodatku", nl: "Je bent het niet eens met de beschikking" }, instructies: BEZWAAR("de Dienst Toeslagen") },
  { id: "toeslagen.aanvragen", instantie: "toeslagen", type: "aanvraag", titel: { pl: "Wniosek o dodatek", nl: "Toeslag aanvragen" }, uitleg: { pl: "Zorgtoeslag, huurtoeslag, kindgebonden budget", nl: "Zorgtoeslag, huurtoeslag, kindgebonden budget" }, velden: [
    { key: "welke", pl: "Który dodatek", nl: "Welke toeslag" }, { key: "inkomen", pl: "Dochód na rok", nl: "Inkomen per jaar" }, { key: "partner", pl: "Partner (imię i BSN)", nl: "Toeslagpartner (naam en BSN)" },
    { key: "zorgverzekeraar", pl: "Ubezpieczalnia zdrowotna", nl: "Zorgverzekeraar" }, { key: "huur", pl: "Czynsz miesięczny", nl: "Maandhuur" }, { key: "kinderen", pl: "Dzieci (imię i data urodzenia)", nl: "Kinderen (naam en geboortedatum)" } ] },
  { id: "toeslagen.wijzigen", instantie: "toeslagen", type: "aanvraag", titel: { pl: "Zmiana danych dodatku", nl: "Wijziging doorgeven" }, uitleg: { pl: "Inny dochód, adres lub rodzina", nl: "Ander inkomen, adres of gezin" }, velden: [
    { key: "welke", pl: "Który dodatek", nl: "Welke toeslag" }, { key: "wijziging", pl: "Co się zmieniło", nl: "Wat is er veranderd" }, { key: "ingangsdatum", pl: "Od kiedy", nl: "Per datum" }, { key: "inkomen", pl: "Nowy dochód na rok", nl: "Nieuw inkomen per jaar" } ] },

  { id: "uwv.ww", instantie: "uwv", type: "aanvraag", titel: { pl: "Zasiłek dla bezrobotnych (WW)", nl: "WW-uitkering aanvragen" }, uitleg: { pl: "Straciłeś pracę", nl: "Je bent je baan kwijt" }, velden: [
    { key: "werkgever", pl: "Ostatni pracodawca", nl: "Laatste werkgever" }, { key: "laatste_werkdag", pl: "Ostatni dzień pracy", nl: "Laatste werkdag" }, { key: "reden", pl: "Powód zakończenia pracy", nl: "Reden einde dienstverband" }, { key: "uren", pl: "Godzin tygodniowo", nl: "Uren per week" }, { key: "loon", pl: "Ostatnie wynagrodzenie", nl: "Laatste loon" } ] },
  { id: "uwv.ziekte", instantie: "uwv", type: "aanvraag", titel: { pl: "Choroba lub niezdolność do pracy", nl: "Ziekte of arbeidsongeschiktheid" }, uitleg: { pl: "Chorujesz i nie możesz pracować", nl: "Je bent ziek en kunt niet werken" }, velden: [
    { key: "werkgever", pl: "Pracodawca", nl: "Werkgever" }, { key: "eerste_ziektedag", pl: "Pierwszy dzień choroby", nl: "Eerste ziektedag" }, { key: "situatie", pl: "Krótko opisz sytuację", nl: "Korte omschrijving van de situatie" } ] },
  { id: "uwv.bezwaar", instantie: "uwv", type: "brief", titel: { pl: "Sprzeciw (bezwaar)", nl: "Bezwaar" }, uitleg: { pl: "Nie zgadzasz się z decyzją UWV", nl: "Je bent het niet eens met het besluit van UWV" }, instructies: BEZWAAR("het UWV") },
  { id: "uwv.reactie", instantie: "uwv", type: "brief", titel: { pl: "Odpowiedź na pismo", nl: "Reactie op een brief" }, uitleg: { pl: "UWV prosi o informacje", nl: "UWV vraagt om informatie" }, instructies: "Reactie op een brief van het UWV. Noem het kenmerk en de datum van de brief. Beantwoord de vragen kort en zakelijk op basis van de aangeleverde gegevens, en verzoek zo nodig om uitstel van de termijn." },

  { id: "svb.kinderbijslag", instantie: "svb", type: "aanvraag", titel: { pl: "Zasiłek na dziecko (kinderbijslag)", nl: "Kinderbijslag aanvragen of wijzigen" }, uitleg: { pl: "Masz dzieci", nl: "Je hebt kinderen" }, velden: [
    { key: "kinderen", pl: "Dzieci (imię i data urodzenia)", nl: "Kinderen (naam en geboortedatum)" }, { key: "woonland", pl: "Gdzie mieszkają dzieci", nl: "Waar wonen de kinderen" }, { key: "partner", pl: "Partner (imię i BSN)", nl: "Partner (naam en BSN)" }, { key: "wijziging", pl: "Co się zmieniło (opcjonalnie)", nl: "Wat is er veranderd (optioneel)" } ] },
  { id: "svb.aow", instantie: "svb", type: "aanvraag", titel: { pl: "Emerytura (AOW)", nl: "AOW aanvragen" }, uitleg: { pl: "Zbliżasz się do wieku emerytalnego", nl: "Je nadert de AOW-leeftijd" }, velden: [
    { key: "woonjaren", pl: "Lata mieszkania w NL", nl: "Jaren gewoond in Nederland" }, { key: "partner", pl: "Partner (imię i BSN)", nl: "Partner (naam en BSN)" }, { key: "buitenland", pl: "Praca lub mieszkanie za granicą", nl: "Werk of wonen in het buitenland" } ] },
  { id: "svb.bezwaar", instantie: "svb", type: "brief", titel: { pl: "Sprzeciw (bezwaar)", nl: "Bezwaar" }, uitleg: { pl: "Nie zgadzasz się z decyzją SVB", nl: "Je bent het niet eens met het besluit van de SVB" }, instructies: BEZWAAR("de Sociale Verzekeringsbank") },

  { id: "gemeente.inschrijving", instantie: "gemeente", type: "aanvraag", titel: { pl: "Meldunek (BRP)", nl: "Inschrijving in de gemeente" }, uitleg: { pl: "Przeprowadzka lub nowy adres", nl: "Verhuizing of nieuw adres" }, velden: [
    { key: "verhuisdatum", pl: "Data przeprowadzki", nl: "Verhuisdatum" }, { key: "nieuw_adres", pl: "Nowy adres", nl: "Nieuw adres" }, { key: "nationaliteit", pl: "Obywatelstwo", nl: "Nationaliteit" }, { key: "huisgenoten", pl: "Osoby w domu", nl: "Huisgenoten" } ] },
  { id: "gemeente.kwijtschelding", instantie: "gemeente", type: "aanvraag", titel: { pl: "Umorzenie podatku gminnego", nl: "Kwijtschelding gemeentebelasting" }, uitleg: { pl: "Nie stać Cię na podatek gminny", nl: "Je kunt de gemeentebelasting niet betalen" }, velden: [
    { key: "inkomen", pl: "Dochód miesięczny", nl: "Inkomen per maand" }, { key: "vermogen", pl: "Oszczędności", nl: "Spaargeld en vermogen" }, { key: "aanslag", pl: "Numer decyzji podatkowej", nl: "Aanslagnummer gemeentebelasting" } ] },
  { id: "gemeente.betalingsregeling", instantie: "gemeente", type: "brief", titel: { pl: "Raty podatku gminnego", nl: "Betalingsregeling gemeentebelasting" }, uitleg: { pl: "Wgraj list z gminy", nl: "Upload de aanslag van de gemeente" }, termijnen: true, instructies: REGELING("de gemeente") },
  { id: "gemeente.bezwaar", instantie: "gemeente", type: "brief", titel: { pl: "Sprzeciw (bezwaar)", nl: "Bezwaar" }, uitleg: { pl: "Nie zgadzasz się z decyzją gminy", nl: "Je bent het niet eens met het besluit van de gemeente" }, instructies: BEZWAAR("de gemeente") },
];

export const soortById = (id: string) => SOORTEN.find((s) => s.id === id);
export const soortenVan = (i: Instantie) => SOORTEN.filter((s) => s.instantie === i);

/** Velden van elke brief (uit het document gelezen). */
export const BRIEF_VELDEN: Veldsoort[] = [
  { key: "naam", pl: "Imię i nazwisko", nl: "Naam" }, { key: "adres", pl: "Adres", nl: "Adres" }, { key: "postcode_plaats", pl: "Kod pocztowy i miejscowość", nl: "Postcode en plaats" },
  { key: "kenmerk", pl: "Numer sprawy (kenmerk)", nl: "Kenmerk" }, { key: "datum_brief", pl: "Data pisma", nl: "Datum brief" }, { key: "bedrag", pl: "Kwota (np. € 1.234,56)", nl: "Bedrag (bijv. € 1.234,56)" },
  { key: "uiterste_datum", pl: "Termin", nl: "Uiterste datum" }, { key: "antwoordadres", pl: "Adres instytucji", nl: "Antwoordadres" }, { key: "onderwerp", pl: "Czego dotyczy pismo", nl: "Waar gaat de brief over" },
];

/** Persoonsgegevens bij een aanvraag. */
export const PERSOON_VELDEN: Veldsoort[] = [
  { key: "bsn", pl: "BSN", nl: "BSN" }, { key: "naam", pl: "Imię i nazwisko", nl: "Naam" }, { key: "geboortedatum", pl: "Data urodzenia", nl: "Geboortedatum" },
  { key: "adres", pl: "Adres", nl: "Adres" }, { key: "postcode_plaats", pl: "Kod pocztowy i miejscowość", nl: "Postcode en plaats" },
];

export const velden = (s: Soort): Veldsoort[] => (s.type === "brief" ? BRIEF_VELDEN : [...PERSOON_VELDEN, ...(s.velden ?? [])]);
