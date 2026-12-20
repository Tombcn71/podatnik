import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { DocumentList, type DocRow } from "@/components/office/document-list";
import { AangifteReview, type ReviewFile } from "@/components/office/aangifte-review";
import { db } from "@/lib/db";
import { dossiers, jaaropgaven, regelingen, users, zaken } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dateFmt, prefixFor } from "@/lib/office-util";
import { INSTANTIE_NAAM, soortById } from "@/lib/zaken";
import { requireOffice } from "@/lib/require-office";

const TEXT = {
  pl: { title: "Dokumenty", scan: "Skanuj", back: "← Wszystkie dokumenty", unknown: "Klient", regeling: "Raty", open: "Otwórz", empty: "Brak nowych dokumentów." },
  nl: { title: "Documenten", scan: "Scan", back: "← Alle documenten", unknown: "Klant", regeling: "Betalingsregeling", open: "Openen", empty: "Nog geen documenten binnengekomen." },
};

export default async function OverviewPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ file?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin/documenten");
  const x = TEXT[locale];
  const prefix = prefixFor(locale);
  const { file: id } = await searchParams;

  const rows = await db
    .select({ id: jaaropgaven.id, dossierId: jaaropgaven.dossierId, ctype: jaaropgaven.contentType, name: jaaropgaven.bestandsnaam, type: jaaropgaven.contentType, createdAt: jaaropgaven.createdAt, status: dossiers.status, intake: dossiers.intake, email: users.email })
    .from(jaaropgaven)
    .innerJoin(dossiers, eq(dossiers.id, jaaropgaven.dossierId))
    .innerJoin(users, eq(users.id, dossiers.userId))
    .orderBy(jaaropgaven.createdAt)
    .limit(100);

  const regs = await db
    .select({ id: regelingen.id, aanslag: regelingen.aanslag, email: users.email, createdAt: regelingen.createdAt, status: regelingen.status, bedrag: regelingen.bedrag, termijnen: regelingen.termijnen })
    .from(regelingen)
    .innerJoin(users, eq(users.id, regelingen.userId))
    .orderBy(desc(regelingen.createdAt))
    .limit(30);

  const zk = await db
    .select({ id: zaken.id, soort: zaken.soort, status: zaken.status, createdAt: zaken.createdAt, email: users.email })
    .from(zaken)
    .innerJoin(users, eq(users.id, zaken.userId))
    .orderBy(desc(zaken.createdAt))
    .limit(100);

  const selected = id ? rows.find((r) => r.id === id) : undefined;
  // één rij per dossier: de oudste foto of pagina staat voorop
  const perDossier = rows.filter((r, i) => rows.findIndex((q) => q.dossierId === r.dossierId) === i).reverse();
  if (selected) {
    const files: ReviewFile[] = rows.filter((r) => r.dossierId === selected.dossierId).map((r) => ({ id: r.id, name: r.name ?? "document", type: r.type }));
    const file = files[0];
    return (
      <div className="px-5 py-8 md:px-8">
        <Link href={`${prefix}/admin/documenten`} className="mb-4 inline-block text-sm font-semibold text-navy underline">{x.back}</Link>
        <AangifteReview key={file.id} files={files} />
      </div>
    );
  }
  const labels = getDictionary(locale).statuses;
  const list: DocRow[] = [
    ...zk.map((r): DocRow => {
      const s = soortById(r.soort);
      return {
        id: r.id, href: `${prefix}/admin/zaak/${r.id}`, soort: "zaak",
        title: s ? s.titel[locale] : r.soort,
        sub: `${s ? INSTANTIE_NAAM[s.instantie][locale] : ""} · ${r.email ?? x.unknown} · ${dateFmt(locale, r.createdAt)}`,
        date: r.createdAt.toISOString(), status: r.status, statusLabel: labels[r.status] ?? r.status,
      };
    }),
    ...regs.map((r): DocRow => ({
      id: r.id, href: `${prefix}/admin/regeling/${r.id}`, soort: "regeling",
      title: (r.aanslag as { naam_op_aanslag?: string } | null)?.naam_op_aanslag || r.email || x.unknown,
      sub: `${x.regeling} · € ${r.bedrag} · ${r.termijnen}× · ${dateFmt(locale, r.createdAt)}`,
      date: r.createdAt.toISOString(), status: r.status, statusLabel: r.status === "concept" ? labels.controle : labels[r.status] ?? r.status,
    })),
    ...perDossier.map((r): DocRow => ({
      id: r.id, href: `${prefix}/admin/documenten?file=${r.id}`, soort: "aangifte",
      title: (r.intake as { name?: string } | null)?.name || r.email || x.unknown,
      sub: `${r.name}${rows.filter((q) => q.dossierId === r.dossierId).length > 1 ? ` (+${rows.filter((q) => q.dossierId === r.dossierId).length - 1})` : ""} · ${dateFmt(locale, r.createdAt)}`,
      date: r.createdAt.toISOString(), status: r.status, statusLabel: labels[r.status] ?? r.status,
    })),
  ].sort((p, q) => q.date.localeCompare(p.date));

  return (
    <div className="px-5 py-8 md:px-8">
      <h1 className="mb-5 text-2xl font-extrabold">{x.title}</h1>
      <DocumentList rows={list} />
    </div>
  );
}
