import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Cell, Head, Row, TableWrap } from "@/components/office/ui";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { dossiers, jaaropgaven, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dateFmt, prefixFor } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";
import { cn } from "@/lib/utils";

const STATUSES = ["upload", "controle", "klaar", "ingediend", "uitbetaald"];

export default async function DossiersPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ status?: string }> }) {
  const { locale } = await params;
  const { status } = await searchParams;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin/dossiers");
  const d = getDictionary(locale);
  const t = d.office;
  const prefix = prefixFor(locale);
  const filter = STATUSES.includes(status ?? "") ? status! : null;

  const rows = await db
    .select({
      id: dossiers.id, jaar: dossiers.jaar, status: dossiers.status, intake: dossiers.intake, createdAt: dossiers.createdAt, email: users.email,
      bestanden: sql<number>`(select count(*)::int from ${jaaropgaven} where ${jaaropgaven.dossierId} = ${dossiers.id})`,
    })
    .from(dossiers)
    .innerJoin(users, eq(users.id, dossiers.userId))
    .where(filter ? eq(dossiers.status, filter) : undefined)
    .orderBy(desc(dossiers.updatedAt));

  const chip = (active: boolean) => cn("rounded-full border px-3.5 py-1.5 text-xs font-bold", active ? "border-navy bg-navy text-white" : "hover:border-navy");
  return (
    <div className="px-5 py-8 md:px-8">
      <Head title={t.m.dossiers} intro={t.intro} />
      <div className="mb-5 flex flex-wrap gap-2" aria-label={t.colStatus}>
        <Link href={`${prefix}/admin/dossiers`} className={chip(!filter)}>{t.p.all}</Link>
        {STATUSES.map((s) => <Link key={s} href={`${prefix}/admin/dossiers?status=${s}`} className={chip(filter === s)}>{d.statuses[s]}</Link>)}
      </div>
      <TableWrap head={[t.colClient, t.colYear, t.colStatus, t.colFiles, t.colCreated]} empty={t.empty} isEmpty={rows.length === 0}>
        {rows.map((r) => (
          <Row key={r.id}>
            <Cell><Link href={`${prefix}/admin/${r.id}`} className="font-bold underline">{(r.intake as { name?: string } | null)?.name || r.email || t.unknown}</Link><div className="text-xs text-muted-foreground">{r.email}</div></Cell>
            <Cell>{r.jaar}</Cell>
            <Cell><Badge variant="secondary">{d.statuses[r.status] ?? r.status}</Badge></Cell>
            <Cell>{r.bestanden}</Cell>
            <Cell className="text-muted-foreground">{dateFmt(locale, r.createdAt)}</Cell>
          </Row>
        ))}
      </TableWrap>
    </div>
  );
}
