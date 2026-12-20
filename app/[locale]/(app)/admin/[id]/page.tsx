import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OfficeStatus } from "@/components/pages/office-status";
import { Page } from "@/components/shared";
import { db } from "@/lib/db";
import { auditLog, dossiers, jaaropgaven, users } from "@/lib/db/schema";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import { requireOffice } from "@/lib/require-office";

export default async function AdminDossierPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const office = await requireOffice(locale, `/admin/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const t = getDictionary(locale).office;
  const prefix = locale === defaultLocale ? "" : `/${locale}`;

  const [d] = await db.select({ dossier: dossiers, email: users.email }).from(dossiers).innerJoin(users, eq(users.id, dossiers.userId)).where(eq(dossiers.id, id));
  if (!d) notFound();
  const files = await db.select().from(jaaropgaven).where(eq(jaaropgaven.dossierId, id));
  await db.insert(auditLog).values({ userId: office.id, action: "dossier.open", dossierId: id });
  const intake = (d.dossier.intake ?? {}) as Record<string, string>;

  return (
    <Page narrow>
      <div className="mb-6 text-xs text-muted-foreground"><Link href={`${prefix}/admin`} className="underline">{t.title}</Link> / {t.crumbDossier}</div>
      <h1 className="text-3xl font-extrabold">{intake.name || d.email} · {d.dossier.jaar}</h1>
      <p className="mt-1 text-muted-foreground">{d.email}</p>

      <h2 className="mt-8 mb-3 text-lg font-bold">{t.statusTitle}</h2>
      <OfficeStatus id={d.dossier.id} status={d.dossier.status} />

      <h2 className="mt-8 mb-3 text-lg font-bold">{t.dataTitle}</h2>
      <dl className="divide-y rounded-xl border text-sm">
        {Object.entries(t.fields).map(([k, label]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="font-semibold">{label}</dt><dd className="text-right">{intake[k] || "—"}</dd></div>
        ))}
      </dl>

      <h2 className="mt-8 mb-3 text-lg font-bold">{t.filesTitle}</h2>
      {files.length ? (
        <ul className="divide-y rounded-xl border text-sm">
          {files.map((f) => (
            <li key={f.id} className="flex items-center justify-between gap-3 px-4 py-3"><a href={`/api/jaaropgaaf/${f.id}`} target="_blank" rel="noopener noreferrer" className="break-all font-semibold underline">{f.bestandsnaam ?? "bestand"}</a><Link href={`${prefix}/admin/documenten?file=${f.id}`} className="shrink-0 rounded-lg bg-navy px-4 py-2 text-xs font-bold text-white">Scan</Link></li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">{t.noFiles}</p>
      )}
    </Page>
  );
}
