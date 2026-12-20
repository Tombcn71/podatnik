import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ZaakDetail } from "@/components/office/zaak-detail";
import { Page } from "@/components/shared";
import { decrypt } from "@/lib/crypto";
import { db } from "@/lib/db";
import { zaken, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { prefixFor } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";
import { INSTANTIE_NAAM, soortById, velden } from "@/lib/zaken";

const TEXT = {
  nl: { back: "← Alle documenten", consent: "Toestemming van de klant", page: "Pagina", files: "Documenten van de klant", at: "op" },
  pl: { back: "← Wszystkie dokumenty", consent: "Zgoda klienta", page: "Strona", files: "Dokumenty klienta", at: "dnia" },
};

export default async function ZaakPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale) || !/^[0-9a-f-]{36}$/i.test(id)) notFound();
  await requireOffice(locale, `/admin/zaak/${id}`);
  const x = TEXT[locale];
  const [r] = await db.select({ z: zaken, email: users.email }).from(zaken).innerJoin(users, eq(users.id, zaken.userId)).where(eq(zaken.id, id));
  const s = r && soortById(r.z.soort);
  if (!r || !s) notFound();
  const values = r.z.veldenEnc ? (JSON.parse(decrypt(r.z.veldenEnc)) as Record<string, string>) : {};
  const pages = (r.z.paginas ?? []) as { pathname: string; type: string }[];
  const consent = r.z.toestemming as { naam: string; datum: string } | null;
  return (
    <Page narrow>
      <Link href={`${prefixFor(locale)}/admin/documenten`} className="mb-4 inline-block text-sm font-semibold text-navy underline">{x.back}</Link>
      <h1 className="text-3xl font-extrabold">{s.titel[locale]}</h1>
      <p className="mt-1 text-muted-foreground">{INSTANTIE_NAAM[s.instantie][locale]} · {values.naam || r.email}</p>
      {consent && <p className="mt-3 rounded-lg bg-muted p-3 text-sm"><b>{x.consent}:</b> {consent.naam} {x.at} {new Date(consent.datum).toLocaleDateString(locale === "pl" ? "pl-PL" : "nl-NL")}</p>}

      {pages.length > 0 && (
        <>
          <h2 className="mt-8 mb-3 text-lg font-bold">{x.files}</h2>
          <div className="grid gap-3 sm:grid-cols-2">
            {pages.map((pg, i) => (
              <a key={pg.pathname} href={`/api/zaak-file/${r.z.id}/${i}`} target="_blank" rel="noopener noreferrer" className="rounded-xl border p-2 text-center text-sm font-semibold underline">
                {pg.type.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/zaak-file/${r.z.id}/${i}`} alt={`${x.page} ${i + 1}`} className="mx-auto max-h-96 w-auto rounded" />
                ) : null}
                {x.page} {i + 1}
              </a>
            ))}
          </div>
        </>
      )}

      <ZaakDetail
        id={r.z.id} soortId={s.id} locale={locale}
        fields={velden(s).map((f) => ({ key: f.key, label: f[locale] }))}
        values={values} onzeker={(r.z.onzeker ?? []) as string[]} brief={r.z.brief} warnings={(r.z.waarschuwingen ?? []) as string[]}
        status={r.z.status} approvedBy={r.z.approvedBy}
      />
    </Page>
  );
}
