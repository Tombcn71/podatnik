import { desc, eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { Cell, Head, Row, TableWrap } from "@/components/office/ui";
import { db } from "@/lib/db";
import { auditLog, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dateTimeFmt } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";

export default async function LogPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin/log");
  const t = getDictionary(locale).office;
  const rows = await db.select({ id: auditLog.id, action: auditLog.action, at: auditLog.createdAt, email: users.email }).from(auditLog).leftJoin(users, eq(users.id, auditLog.userId)).orderBy(desc(auditLog.createdAt)).limit(200);
  return (
    <div className="px-5 py-8 md:px-8">
      <Head title={t.m.log} />
      <TableWrap head={[t.p.what, t.p.who, t.p.when]} empty={t.p.none} isEmpty={rows.length === 0}>
        {rows.map((r) => (
          <Row key={r.id}>
            <Cell>{t.p.actions[r.action] ?? r.action}</Cell>
            <Cell className="text-muted-foreground">{r.email ?? "—"}</Cell>
            <Cell className="text-muted-foreground">{dateTimeFmt(locale, r.at)}</Cell>
          </Row>
        ))}
      </TableWrap>
    </div>
  );
}
