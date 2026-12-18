import { desc, eq, sql } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Cell, Head, Row, TableWrap } from "@/components/office/ui";
import { db } from "@/lib/db";
import { dossiers, regelingen, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dateFmt } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";

export default async function ClientsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin/clients");
  const t = getDictionary(locale).office;
  const rows = await db
    .select({
      id: users.id, email: users.email, createdAt: users.createdAt,
      cases: sql<number>`(select count(*)::int from ${dossiers} where ${dossiers.userId} = ${users.id})`,
      requests: sql<number>`(select count(*)::int from ${regelingen} where ${regelingen.userId} = ${users.id})`,
    })
    .from(users)
    .where(eq(users.role, "klant"))
    .orderBy(desc(users.createdAt));
  return (
    <div className="px-5 py-8 md:px-8">
      <Head title={t.m.clients} />
      <TableWrap head={[t.p.email, t.p.cases, t.p.requestsCol, t.p.since]} empty={t.p.none} isEmpty={rows.length === 0}>
        {rows.map((r) => (
          <Row key={r.id}>
            <Cell className="font-semibold">{r.email ?? "—"}</Cell>
            <Cell>{r.cases}</Cell>
            <Cell>{r.requests}</Cell>
            <Cell className="text-muted-foreground">{dateFmt(locale, r.createdAt)}</Cell>
          </Row>
        ))}
      </TableWrap>
    </div>
  );
}
