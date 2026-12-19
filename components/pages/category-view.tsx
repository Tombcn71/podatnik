"use client";

import { CameraIcon } from "lucide-react";
import Link from "next/link";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Accent, ArticleCard, Crumb, Eyebrow, Page } from "@/components/shared";
import type { CategoryId } from "@/lib/categories";
import { SOORTEN, soortenVan, type Instantie, type Soort } from "@/lib/zaken";

const TEXT = {
  pl: {
    can: "Co możesz tu załatwić", how: "Jak to działa", steps: ["Zrób zdjęcie listu lub wgraj dokumenty.", "My odczytujemy dane i przygotowujemy sprawę.", "Księgowy sprawdza wszystko i załatwia to za Ciebie."],
    brief: (k: string) => `Dostałem list od: ${k}`, briefText: "Zrób zdjęcie. Sami rozpoznamy, co to za pismo i co możesz zrobić.",
  },
  nl: {
    can: "Wat je hier kunt regelen", how: "Zo werkt het", steps: ["Maak een foto van de brief of upload je documenten.", "Wij lezen de gegevens uit en maken de zaak klaar.", "De boekhouder controleert alles en regelt het voor je."],
    brief: (k: string) => `Ik heb een brief van ${k}`, briefText: "Maak een foto. We herkennen zelf wat voor brief het is en wat je kunt doen.",
  },
};

/** Korte uitleg per onderwerp: wat is het en waarom is het belangrijk. Algemeen en zonder beloftes. */
const UITLEG: Record<CategoryId, { pl: [string, string]; nl: [string, string] }> = {
  podatki: {
    nl: ["De Belastingdienst int belastingen. Van je loon wordt al loonheffing ingehouden. Met de jaarlijkse aangifte inkomstenbelasting wordt bekeken of dat te veel of te weinig was.", "Soms krijg je daardoor geld terug, soms moet je bijbetalen. Krijg je een brief met een bedrag dat je niet in één keer kunt betalen, dan kun je vragen om een betalingsregeling."],
    pl: ["Belastingdienst pobiera podatki. Z wynagrodzenia jest już potrącana zaliczka. Roczne zeznanie podatkowe pokazuje, czy było tego za dużo, czy za mało.", "Czasem dostajesz zwrot, czasem musisz dopłacić. Jeśli dostaniesz pismo z kwotą, której nie możesz zapłacić naraz, możesz poprosić o rozłożenie na raty."],
  },
  dodatki: {
    nl: ["Toeslagen zijn een bijdrage van de overheid, bijvoorbeeld zorgtoeslag, huurtoeslag, kindgebonden budget en kinderopvangtoeslag. Of je er recht op hebt, hangt af van je inkomen, vermogen en gezinssituatie.", "Je krijgt eerst een voorschot. Verandert er iets, zoals je inkomen of je woonsituatie, dan moet je dat op tijd doorgeven. Anders kan achteraf blijken dat je geld moet terugbetalen."],
    pl: ["Dodatki to wsparcie od państwa, na przykład zorgtoeslag, huurtoeslag, kindgebonden budget i kinderopvangtoeslag. Prawo do dodatku zależy od dochodu, majątku i sytuacji rodzinnej.", "Najpierw dostajesz zaliczkę. Gdy coś się zmieni, na przykład dochód lub miejsce zamieszkania, trzeba to zgłosić na czas. W przeciwnym razie później może trzeba będzie zwrócić pieniądze."],
  },
  uwv: {
    nl: ["Het UWV regelt uitkeringen voor werknemers: de WW als je werkloos wordt, en uitkeringen bij ziekte en arbeidsongeschiktheid.", "De voorwaarden hangen af van onder meer je arbeidsverleden. Let op de termijnen: een aanvraag of reactie die te laat komt, kan gevolgen hebben voor je uitkering."],
    pl: ["UWV wypłaca świadczenia dla pracowników: WW, gdy tracisz pracę, oraz zasiłki przy chorobie i niezdolności do pracy.", "Warunki zależą między innymi od historii zatrudnienia. Pilnuj terminów: spóźniony wniosek lub odpowiedź może wpłynąć na Twoje świadczenie."],
  },
  svb: {
    nl: ["De SVB betaalt onder andere kinderbijslag en AOW uit. Kinderbijslag is een bijdrage in de kosten van je kinderen, AOW is het pensioen vanaf de AOW-leeftijd.", "Ook als kinderen in een ander EU-land wonen, kan er soms recht op kinderbijslag zijn. Veranderingen in je gezin moet je doorgeven."],
    pl: ["SVB wypłaca między innymi kinderbijslag i AOW. Kinderbijslag to dopłata do kosztów utrzymania dzieci, a AOW to emerytura po osiągnięciu wieku emerytalnego.", "Także gdy dzieci mieszkają w innym kraju UE, czasem przysługuje kinderbijslag. Zmiany w rodzinie trzeba zgłaszać."],
  },
  gemeente: {
    nl: ["De gemeente regelt de inschrijving in de BRP (wie in Nederland gaat wonen, moet zich inschrijven), en lokale belastingen zoals afvalstoffenheffing, rioolheffing en OZB.", "Een inschrijving heb je onder meer nodig voor een BSN en voor veel andere zaken. Kun je de gemeentebelasting niet betalen, dan zijn er mogelijkheden zoals kwijtschelding of een betalingsregeling."],
    pl: ["Gmina odpowiada za meldunek w BRP (kto zamieszkuje w Holandii, musi się zameldować) oraz za lokalne podatki, takie jak opłata za śmieci, kanalizację i OZB.", "Meldunek jest potrzebny między innymi do uzyskania BSN i do wielu innych spraw. Jeśli nie możesz zapłacić podatku gminnego, są możliwości, takie jak umorzenie lub raty."],
  },
  raty: {
    nl: ["Belastingdienst, Dienst Toeslagen en gemeenten staan vaak toe dat je een bedrag in termijnen betaalt, als je het niet in één keer kunt betalen. Je moet daar zelf om vragen.", "Reageer op tijd op een betalingsherinnering of brief. Wie niets doet, loopt het risico op extra kosten of invordering."],
    pl: ["Belastingdienst, Dienst Toeslagen i gminy często zgadzają się na płatność w ratach, jeśli nie możesz zapłacić całości naraz. Trzeba o to poprosić samemu.", "Reaguj na czas na przypomnienie o płatności lub pismo. Kto nic nie robi, ryzykuje dodatkowe koszty lub egzekucję."],
  },
};

const INSTANTIE: Partial<Record<CategoryId, Instantie>> = { podatki: "belastingdienst", dodatki: "toeslagen", uwv: "uwv", svb: "svb", gemeente: "gemeente" };

export function CategoryView({ id }: { id: CategoryId }) {
  const { t, locale } = useLocale();
  const href = useHref();
  const x = TEXT[locale];
  const c = t.categories[id];
  const articles = t.articles.filter((a) => a.category === id);
  const instantie = INSTANTIE[id];
  const soorten: Soort[] = instantie ? soortenVan(instantie) : SOORTEN.filter((s) => s.id.endsWith(".betalingsregeling"));
  return (
    <Page>
      <Crumb label={c.name} />
      <Eyebrow>{c.authority}</Eyebrow>
      <h1 className="mt-4 text-4xl font-extrabold md:text-5xl">{c.name}<Accent /></h1>
      <p className="mt-4 max-w-xl text-[17px] text-muted-foreground">{c.desc}</p>

      <Link href={href("/zaak/brief")} className="mt-6 flex items-center gap-4 rounded-xl border p-5 hover:border-navy">
        <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-orange/15 text-brand-orange"><CameraIcon className="size-6" /></span>
        <span><b className="block text-lg">{x.brief(c.authority)}</b><span className="text-sm text-muted-foreground">{x.briefText}</span></span>
      </Link>

      <div className="mt-8 max-w-2xl space-y-3 text-[16px] leading-relaxed">
        {UITLEG[id][locale].map((p) => <p key={p}>{p}</p>)}
      </div>

      <h2 className="mt-10 mb-4 text-[26px] font-extrabold">{x.can}</h2>
      <div className="grid gap-3.5 sm:grid-cols-2">
        {soorten.map((s) => (
          <Link key={s.id} href={href(s.link ?? `/zaak/${s.id}`)} className="rounded-xl border p-5 hover:border-navy">
            <b className="block text-lg">{s.titel[locale]}</b>
            <span className="text-sm text-muted-foreground">{s.uitleg[locale]}</span>
          </Link>
        ))}
      </div>
      <h2 className="mt-10 mb-4 text-[26px] font-extrabold">{x.how}</h2>
      <ol className="grid gap-3.5 sm:grid-cols-3">
        {x.steps.map((s, i) => (
          <li key={s} className="rounded-xl bg-muted p-5">
            <span className="mb-2 flex size-8 items-center justify-center rounded-full bg-brand-orange font-extrabold text-white">{i + 1}</span>
            {s}
          </li>
        ))}
      </ol>

      {articles.length > 0 && (
        <>
          <h2 className="mt-12 mb-6 text-[28px] font-extrabold">{t.common.usefulInfo}</h2>
          <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
            {articles.map((a) => <ArticleCard key={a.slug} slug={a.slug} />)}
          </div>
        </>
      )}
    </Page>
  );
}
