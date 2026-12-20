import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { BriefEditor } from "@/components/office/brief-editor";
import { Page } from "@/components/shared";
import { db } from "@/lib/db";
import { regelingen, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { prefixFor } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";
import { plan } from "@/lib/termijnen";

const TEXT = {
  pl: { back: "← Wszystkie dokumenty", title: "Wniosek o rozłożenie na raty", data: "Dane z decyzji", plan: "Raty", letter: "Pismo do Belastingdienst", warn: "Sprawdź", ok: "Kwoty i numer decyzji zgadzają się z pismem.", file: "Dokument klienta", page: "Strona" },
  nl: { back: "← Alle documenten", title: "Verzoek betalingsregeling", data: "Gegevens uit de aanslag", plan: "Termijnen", letter: "Brief aan de Belastingdienst", warn: "Controleer", ok: "Bedragen en aanslagnummer kloppen met de brief.", file: "Document van de klant", page: "Pagina" },
};
const LABEL: Record<"pl" | "nl", Record<string, string>> = {
  nl: { naam_op_aanslag: "Naam", adres_op_aanslag: "Adres", postcode_plaats_op_aanslag: "Postcode en plaats", belastingsoort: "Soort belasting", belastingjaar: "Jaar", aanslagnummer: "Aanslagnummer", bedrag: "Bedrag", dagtekening: "Dagtekening", uiterste_betaaldatum: "Uiterste betaaldatum", antwoordadres: "Antwoordadres" },
  pl: { naam_op_aanslag: "Imię i nazwisko", adres_op_aanslag: "Adres", postcode_plaats_op_aanslag: "Kod pocztowy i miejscowość", belastingsoort: "Rodzaj podatku", belastingjaar: "Rok", aanslagnummer: "Numer decyzji", bedrag: "Kwota", dagtekening: "Data pisma", uiterste_betaaldatum: "Termin płatności", antwoordadres: "Adres Belastingdienst" },
};

export default async function RegelingPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireOffice(locale, `/admin/regeling/${id}`);
  const x = TEXT[locale];
  const [r] = await db.select({ r: regelingen, email: users.email }).from(regelingen).innerJoin(users, eq(users.id, regelingen.userId)).where(eq(regelingen.id, id));
  if (!r) notFound();
  const a = (r.r.aanslag ?? {}) as Record<string, string>;
  const p = plan(a.bedrag, String(r.r.termijnen), r.r.eersteTermijn ?? undefined);
  const pages = ((r.r.paginas ?? []) as { pathname: string; type: string }[]);
  const warnings = (r.r.waarschuwingen ?? []) as string[];
  return (
    <Page narrow>
      <Link href={`${prefixFor(locale)}/admin/documenten`} className="mb-4 inline-block text-sm font-semibold text-navy underline">{x.back}</Link>
      <h1 className="text-3xl font-extrabold">{x.title}</h1>
      <p className="mt-1 text-muted-foreground">{a.naam_op_aanslag || r.email}</p>

      {pages.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-lg font-bold">{x.file}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {pages.map((pg, i) => (
              <a key={pg.pathname} href={`/api/regeling-file/${r.r.id}/${i}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border p-2 text-center text-sm font-semibold underline">
                {pg.type.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/regeling-file/${r.r.id}/${i}`} alt={`${x.page} ${i + 1}`} className="mx-auto max-h-96 w-auto rounded" />
                ) : null}
                {x.page} {i + 1}
              </a>
            ))}
          </div>
        </>
      )}

      <h2 className="mt-8 mb-3 text-lg font-bold">{x.data}</h2>
      <dl className="divide-y rounded-xl border text-sm">
        {Object.keys(LABEL[locale]).map((k) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="font-semibold">{LABEL[locale][k]}</dt><dd className="text-right">{a[k] || "—"}</dd></div>
        ))}
      </dl>

      <h2 className="mt-8 mb-3 text-lg font-bold">{x.plan}</h2>
      <p className="rounded-xl border p-4 text-sm">{p ? p.text.replace("Betalingsregeling (berekend): ", "") : "—"}</p>

      <h2 className="mt-8 mb-3 text-lg font-bold">{x.letter}</h2>
      {warnings.length ? (
        <ul className="mb-3 list-disc rounded-lg bg-muted p-4 pl-8 text-sm"><li className="-ml-1 list-none font-bold">{x.warn}</li>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
      ) : (
        <p className="mb-3 text-sm font-semibold text-success">{x.ok}</p>
      )}
      <BriefEditor id={r.r.id} content={r.r.brief ?? ""} status={r.r.status} approvedBy={r.r.approvedBy} />
    </Page>
  );
}
