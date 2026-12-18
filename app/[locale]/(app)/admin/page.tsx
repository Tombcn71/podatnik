import { eq } from "drizzle-orm";
import { notFound } from "next/navigation";
import { IntakeFlow, type IntakeFile } from "@/components/office/intake-flow";
import { db } from "@/lib/db";
import { jaaropgaven } from "@/lib/db/schema";
import { isLocale } from "@/lib/i18n/config";
import { requireOffice } from "@/lib/require-office";

export default async function OverviewPage({ params, searchParams }: { params: Promise<{ locale: string }>; searchParams: Promise<{ file?: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireOffice(locale, "/admin");
  const { file: id } = await searchParams;
  let file: IntakeFile | undefined;
  if (id && /^[0-9a-f-]{36}$/i.test(id)) {
    const [row] = await db.select({ id: jaaropgaven.id, name: jaaropgaven.bestandsnaam, type: jaaropgaven.contentType }).from(jaaropgaven).where(eq(jaaropgaven.id, id));
    if (row) file = { id: row.id, name: row.name ?? "document", type: row.type };
  }
  return (
    <div className="px-5 py-8 md:px-8">
      <IntakeFlow key={file?.id ?? "upload"} file={file} />
    </div>
  );
}
