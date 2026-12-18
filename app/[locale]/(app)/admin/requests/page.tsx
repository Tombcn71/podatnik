import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Cell, Head, Row, TableWrap } from "@/components/office/ui";
import { db } from "@/lib/db";
import { regelingen, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { euro } from "@/lib/format";
import { dateFmt } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";

export default async function RequestsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin/requests");
  const t = getDictionary(locale).office;
  const rows = await db.select({ id: regelingen.id, soort: regelingen.soort, bedrag: regelingen.bedrag, termijnen: regelingen.termijnen, at: regelingen.createdAt, email: users.email }).from(regelingen).innerJoin(users, eq(users.id, regelingen.userId)).orderBy(desc(regelingen.createdAt));
  return (
    <div className="px-5 py-8 md:px-8">
      <Head title={t.m.requests} />
      <TableWrap head={[t.p.client, t.p.kind, t.p.amount, t.p.months, t.p.when]} empty={t.p.none} isEmpty={rows.length === 0}>
        {rows.map((r) => (
          <Row key={r.id}>
            <Cell className="font-semibold">{r.email ?? "—"}</Cell>
            <Cell>{r.soort}</Cell>
            <Cell>{euro(locale, r.bedrag)}</Cell>
            <Cell>{r.termijnen}</Cell>
            <Cell className="text-muted-foreground">{dateFmt(locale, r.at)}</Cell>
          </Row>
        ))}
      </TableWrap>
    </div>
  );
}
