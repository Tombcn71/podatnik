import { eq } from "drizzle-orm";
import Link from "next/link";
import { notFound } from "next/navigation";
import { OfficeStatus } from "@/components/pages/office-status";
import { Page } from "@/components/shared";
import { db } from "@/lib/db";
import { auditLog, dossiers, jaaropgaven, users } from "@/lib/db/schema";
import { defaultLocale, isLocale } from "@/lib/i18n/config";
import { requireOffice } from "@/lib/require-office";

const LABELS: Record<string, string> = { name: "Naam profiel", residence: "Woonsituatie", income: "Jaarinkomen (€)", withheld: "Ingehouden belasting (€)", partner: "Fiscaal partner", foreign: "Inkomen buitenland", home: "Eigen woning", extra: "Overig" };

export default async function AdminDossierPage({ params }: { params: Promise<{ locale: string; id: string }> }) {
  const { locale, id } = await params;
  if (!isLocale(locale)) notFound();
  const office = await requireOffice(locale, `/admin/${id}`);
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const prefix = locale === defaultLocale ? "" : `/${locale}`;

  const [d] = await db.select({ dossier: dossiers, email: users.email }).from(dossiers).innerJoin(users, eq(users.id, dossiers.userId)).where(eq(dossiers.id, id));
  if (!d) notFound();
  const files = await db.select().from(jaaropgaven).where(eq(jaaropgaven.dossierId, id));
  await db.insert(auditLog).values({ userId: office.id, action: "dossier.open", dossierId: id });
  const intake = (d.dossier.intake ?? {}) as Record<string, string>;

  return (
    <Page narrow>
      <div className="mb-6 text-xs text-muted-foreground"><Link href={`${prefix}/admin`} className="underline">Kantoor</Link> / Dossier</div>
      <h1 className="text-3xl font-extrabold">{intake.name || d.email} · {d.dossier.jaar}</h1>
      <p className="mt-1 text-muted-foreground">{d.email}</p>

      <h2 className="mt-8 mb-3 text-lg font-bold">Status</h2>
      <OfficeStatus id={d.dossier.id} status={d.dossier.status} />

      <h2 className="mt-8 mb-3 text-lg font-bold">Ingevulde gegevens</h2>
      <dl className="divide-y rounded-xl border text-sm">
        {Object.entries(LABELS).map(([k, label]) => (
          <div key={k} className="flex justify-between gap-4 px-4 py-3"><dt className="font-semibold">{label}</dt><dd className="text-right">{intake[k] || "—"}</dd></div>
        ))}
      </dl>

      <h2 className="mt-8 mb-3 text-lg font-bold">Jaaropgaven</h2>
      {files.length ? (
        <ul className="divide-y rounded-xl border text-sm">
          {files.map((f) => (
            <li key={f.id} className="px-4 py-3"><a href={`/api/jaaropgaaf/${f.id}`} target="_blank" rel="noopener noreferrer" className="break-all font-semibold underline">{f.bestandsnaam ?? "bestand"}</a></li>
          ))}
        </ul>
      ) : (
        <p className="rounded-lg bg-muted p-4 text-sm text-muted-foreground">Nog geen bestanden.</p>
      )}
    </Page>
  );
}
