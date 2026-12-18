import { desc, eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cell, Head, Row, TableWrap } from "@/components/office/ui";
import { db } from "@/lib/db";
import { dossiers, jaaropgaven, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dateFmt, prefixFor } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";

export default async function DocumentsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin/documents");
  const t = getDictionary(locale).office;
  const prefix = prefixFor(locale);
  const rows = await db
    .select({ id: jaaropgaven.id, name: jaaropgaven.bestandsnaam, at: jaaropgaven.createdAt, jaar: dossiers.jaar, dossierId: dossiers.id, email: users.email })
    .from(jaaropgaven)
    .innerJoin(dossiers, eq(dossiers.id, jaaropgaven.dossierId))
    .innerJoin(users, eq(users.id, dossiers.userId))
    .orderBy(desc(jaaropgaven.createdAt));
  return (
    <div className="px-5 py-8 md:px-8">
      <Head title={t.m.documents} />
      <TableWrap head={[t.p.file, t.p.client, t.colYear, t.p.when]} empty={t.p.none} isEmpty={rows.length === 0}>
        {rows.map((r) => (
          <Row key={r.id}>
            <Cell><a href={`/api/jaaropgaaf/${r.id}`} target="_blank" rel="noopener noreferrer" className="break-all font-bold underline">{r.name ?? "bestand"}</a></Cell>
            <Cell><Link href={`${prefix}/admin/${r.dossierId}`} className="underline">{r.email ?? "—"}</Link></Cell>
            <Cell>{r.jaar}</Cell>
            <Cell className="text-muted-foreground">{dateFmt(locale, r.at)}</Cell>
          </Row>
        ))}
      </TableWrap>
    </div>
  );
}
