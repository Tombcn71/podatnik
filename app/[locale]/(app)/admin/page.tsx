import { desc, eq, sql } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Page } from "@/components/shared";
import { Badge } from "@/components/ui/badge";
import { db } from "@/lib/db";
import { dossiers, jaaropgaven, users } from "@/lib/db/schema";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { requireOffice } from "@/lib/require-office";
import { getDictionary } from "@/lib/i18n/dictionaries";

export default async function AdminPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin");
  const t = getDictionary(locale).office;
  const st = getDictionary(locale).statuses;
  const prefix = locale === defaultLocale ? "" : `/${locale}`;

  const rows = await db
    .select({
      id: dossiers.id, jaar: dossiers.jaar, status: dossiers.status, intake: dossiers.intake, createdAt: dossiers.createdAt,
      email: users.email, bestanden: sql<number>`(select count(*)::int from ${jaaropgaven} where ${jaaropgaven.dossierId} = ${dossiers.id})`,
    })
    .from(dossiers)
    .innerJoin(users, eq(users.id, dossiers.userId))
    .orderBy(desc(dossiers.updatedAt));

  return (
    <Page>
      <h1 className="text-4xl font-extrabold md:text-5xl">{t.title}<span className="text-brand-orange">.</span></h1>
      <p className="mt-3 text-muted-foreground">{t.intro}</p>
      <div className="mt-8 overflow-x-auto rounded-xl border">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="bg-muted text-xs font-bold uppercase tracking-wide text-muted-foreground">
            <tr><th className="px-4 py-3">{t.colClient}</th><th className="px-4 py-3">{t.colYear}</th><th className="px-4 py-3">{t.colStatus}</th><th className="px-4 py-3">{t.colFiles}</th><th className="px-4 py-3">{t.colCreated}</th></tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id} className="border-t hover:bg-muted/50">
                <td className="px-4 py-3"><Link href={`${prefix}/admin/${r.id}`} className="font-bold underline">{(r.intake as { name?: string } | null)?.name || r.email || t.unknown}</Link><div className="text-xs text-muted-foreground">{r.email}</div></td>
                <td className="px-4 py-3">{r.jaar}</td>
                <td className="px-4 py-3"><Badge variant="secondary">{st[r.status] ?? r.status}</Badge></td>
                <td className="px-4 py-3">{r.bestanden}</td>
                <td className="px-4 py-3 text-muted-foreground">{r.createdAt.toLocaleDateString(locale === "pl" ? "pl-PL" : "nl-NL")}</td>
              </tr>
            ))}
            {rows.length === 0 && <tr><td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">{t.empty}</td></tr>}
          </tbody>
        </table>
      </div>
    </Page>
  );
}
