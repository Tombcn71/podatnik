import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExactDemo } from "@/components/demo/exact-demo";
import { Cell, Head, Row, TableWrap } from "@/components/office/ui";
import { db } from "@/lib/db";
import { auditLog, dossiers, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dateTimeFmt, prefixFor } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";

export default async function OverviewPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin");
  const d = getDictionary(locale);
  const t = d.office;
  const prefix = prefixFor(locale);

  const [counts, [clients], todo, recent] = await Promise.all([
    db.select({ status: dossiers.status, n: sql<number>`count(*)::int` }).from(dossiers).groupBy(dossiers.status),
    db.select({ n: sql<number>`count(*)::int` }).from(users).where(eq(users.role, "klant")),
    db.select({ id: dossiers.id, jaar: dossiers.jaar, intake: dossiers.intake, email: users.email }).from(dossiers).innerJoin(users, eq(users.id, dossiers.userId)).where(eq(dossiers.status, "controle")).orderBy(desc(dossiers.updatedAt)).limit(6),
    db.select({ action: auditLog.action, at: auditLog.createdAt, email: users.email }).from(auditLog).leftJoin(users, eq(users.id, auditLog.userId)).orderBy(desc(auditLog.createdAt)).limit(8),
  ]);
  const n = (s: string) => counts.find((c) => c.status === s)?.n ?? 0;
  const cards: [string, number, string][] = [
    [t.p.kpiCheck, n("controle"), "/admin/dossiers?status=controle"],
    [t.p.kpiReady, n("klaar"), "/admin/dossiers?status=klaar"],
    [t.p.kpiFiled, n("ingediend"), "/admin/dossiers?status=ingediend"],
    [t.p.kpiClients, clients?.n ?? 0, "/admin/clients"],
  ];

  return (
    <div className="px-5 py-8 md:px-8">
      <Head title={t.m.overview} intro={t.intro} />
      <div className="mb-10"><ExactDemo /></div>
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {cards.map(([label, value, to]) => (
          <Link key={label} href={`${prefix}${to}`} className="rounded-xl border p-5 hover:border-navy">
            <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className="mt-2 text-4xl font-extrabold tracking-tight text-navy">{value}</p>
          </Link>
        ))}
      </div>
      <div className="mt-10 grid gap-8 xl:grid-cols-2">
        <section>
          <h2 className="mb-3 text-lg font-bold">{t.p.todoTitle}</h2>
          <TableWrap head={[t.colClient, t.colYear]} empty={t.p.noTodo} isEmpty={todo.length === 0}>
            {todo.map((r) => (
              <Row key={r.id}>
                <Cell><Link href={`${prefix}/admin/${r.id}`} className="font-bold underline">{(r.intake as { name?: string } | null)?.name || r.email}</Link></Cell>
                <Cell>{r.jaar}</Cell>
              </Row>
            ))}
          </TableWrap>
        </section>
        <section>
          <h2 className="mb-3 text-lg font-bold">{t.p.recentTitle}</h2>
          <TableWrap head={[t.p.what, t.p.who, t.p.when]} empty={t.p.none} isEmpty={recent.length === 0}>
            {recent.map((r, i) => (
              <Row key={i}>
                <Cell>{t.p.actions[r.action] ?? r.action}</Cell>
                <Cell className="text-muted-foreground">{r.email ?? "—"}</Cell>
                <Cell className="text-muted-foreground">{dateTimeFmt(locale, r.at)}</Cell>
              </Row>
            ))}
          </TableWrap>
        </section>
      </div>
    </div>
  );
}
