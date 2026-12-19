import { desc, eq } from "drizzle-orm";
import { FileTextIcon, ScanLineIcon } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { AangifteReview, type ReviewFile } from "@/components/office/aangifte-review";
import { buttonVariants } from "@/components/ui/button";
import { db } from "@/lib/db";
import { dossiers, jaaropgaven, regelingen, users } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { dateFmt, prefixFor } from "@/lib/office-util";
import { requireOffice } from "@/lib/require-office";
import { cn } from "@/lib/utils";

const TEXT = {
  pl: { title: "Nowe dokumenty", scan: "Skanuj", back: "← Wszystkie dokumenty", unknown: "Klient", regeling: "Raty", open: "Otwórz", empty: "Brak nowych dokumentów." },
  nl: { title: "Binnengekomen documenten", scan: "Scan", back: "← Alle documenten", unknown: "Klant", regeling: "Betalingsregeling", open: "Openen", empty: "Nog geen documenten binnengekomen." },
};

export default async function OverviewPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ file?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin");
  const x = TEXT[locale];
  const prefix = prefixFor(locale);
  const { file: id } = await searchParams;

  const rows = await db
    .select({ id: jaaropgaven.id, name: jaaropgaven.bestandsnaam, type: jaaropgaven.contentType, createdAt: jaaropgaven.createdAt, status: dossiers.status, intake: dossiers.intake, email: users.email })
    .from(jaaropgaven)
    .innerJoin(dossiers, eq(dossiers.id, jaaropgaven.dossierId))
    .innerJoin(users, eq(users.id, dossiers.userId))
    .orderBy(desc(jaaropgaven.createdAt))
    .limit(30);

  const regs = await db
    .select({ id: regelingen.id, aanslag: regelingen.aanslag, email: users.email, createdAt: regelingen.createdAt, bedrag: regelingen.bedrag, termijnen: regelingen.termijnen })
    .from(regelingen)
    .innerJoin(users, eq(users.id, regelingen.userId))
    .orderBy(desc(regelingen.createdAt))
    .limit(30);

  const selected = id ? rows.find((r) => r.id === id) : undefined;
  if (selected) {
    const file: ReviewFile = { id: selected.id, name: selected.name ?? "document", type: selected.type };
    return (
      <div className="px-5 py-8 md:px-8">
        <Link href={`${prefix}/admin`} className="mb-4 inline-block text-sm font-semibold text-navy underline">{x.back}</Link>
        <AangifteReview key={file.id} file={file} />
      </div>
    );
  }
  if (rows.length === 0 && regs.length === 0) {
    return <p className="px-5 py-10 text-muted-foreground md:px-8">{x.empty}</p>;
  }
  return (
    <div className="px-5 py-8 md:px-8">
      <h1 className="mb-5 text-2xl font-extrabold">{x.title}</h1>
      <ul className="divide-y rounded-xl border">
        {regs.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <FileTextIcon className="size-5 shrink-0 text-brand-orange" />
              <div className="min-w-0">
                <p className="truncate font-bold">{(r.aanslag as { naam_op_aanslag?: string } | null)?.naam_op_aanslag || r.email || x.unknown}</p>
                <p className="truncate text-sm text-muted-foreground">{x.regeling} · € {r.bedrag} · {r.termijnen}× · {dateFmt(locale, r.createdAt)}</p>
              </div>
            </div>
            <Link href={`${prefix}/admin/regeling/${r.id}`} className={cn(buttonVariants(), "h-10 shrink-0 rounded-lg px-5 font-bold")}>{x.open}</Link>
          </li>
        ))}
        {rows.map((r) => (
          <li key={r.id} className="flex items-center justify-between gap-4 px-5 py-4">
            <div className="flex min-w-0 items-center gap-3">
              <FileTextIcon className="size-5 shrink-0 text-navy" />
              <div className="min-w-0">
                <p className="truncate font-bold">{(r.intake as { name?: string } | null)?.name || r.email || x.unknown}</p>
                <p className="truncate text-sm text-muted-foreground">{r.name} · {dateFmt(locale, r.createdAt)} · {getDictionary(locale).statuses[r.status] ?? r.status}</p>
              </div>
            </div>
            <Link href={`${prefix}/admin?file=${r.id}`} className={cn(buttonVariants(), "h-10 shrink-0 gap-2 rounded-lg px-5 font-bold")}><ScanLineIcon className="size-4" />{x.scan}</Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
