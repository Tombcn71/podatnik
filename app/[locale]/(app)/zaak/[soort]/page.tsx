import { notFound } from "next/navigation";
import { ZaakWizard } from "@/components/wizard/zaak-wizard";
import { isLocale } from "@/lib/i18n/config";
import { requireUser } from "@/lib/require-user";
import { soortById } from "@/lib/zaken";

/** /zaak/brief = "ik heb een brief gekregen"; /zaak/<soort> = direct een gekozen zaak. */
export default async function ZaakStart({ params }: { params: Promise<{ locale: string; soort: string }> }) {
  const { locale, soort } = await params;
  if (!isLocale(locale)) notFound();
  await requireUser(locale, `/zaak/${soort}`);
  if (soort !== "brief" && !soortById(soort)) notFound();
  return (
    <ZaakWizard soortId={soort === "brief" ? undefined : soort} />
  );
}
