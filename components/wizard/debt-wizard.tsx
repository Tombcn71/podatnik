"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { leesAanslag, saveRegeling } from "@/app/actions/regeling";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { Field, SummaryRow, WizardShell } from "@/components/wizard/wizard-shell";
import { euro } from "@/lib/format";
import { safeName, UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/lib/upload";
import { useUserId } from "@/lib/use-user-id";

type A = Record<"aanslagnummer" | "belastingsoort" | "belastingjaar" | "bedrag" | "dagtekening" | "uiterste_betaaldatum" | "naam_op_aanslag" | "adres_op_aanslag" | "postcode_plaats_op_aanslag" | "antwoordadres", string>;
const EMPTY: A = { aanslagnummer: "", belastingsoort: "", belastingjaar: "", bedrag: "", dagtekening: "", uiterste_betaaldatum: "", naam_op_aanslag: "", adres_op_aanslag: "", postcode_plaats_op_aanslag: "", antwoordadres: "" };

const TEXT = {
  pl: {
    s0: "Wgraj decyzję lub pismo z Belastingdienst", s0Hint: "PDF, JPG lub PNG, do 15 MB.", reading: "Odczytujemy dokument…", unreadable: "Nie udało się odczytać dokumentu. Uzupełnij dane ręcznie.",
    demo: "Przykładowe dane (odczyt AI jeszcze nie jest włączony). Sprawdź i popraw.", fileError: "Ten plik nie jest obsługiwany lub jest za duży.",
    s1: "Sprawdź dane i wybierz raty",
    f: { naam_op_aanslag: "Imię i nazwisko", adres_op_aanslag: "Adres", postcode_plaats_op_aanslag: "Kod pocztowy i miejscowość", belastingsoort: "Rodzaj podatku", belastingjaar: "Rok", aanslagnummer: "Numer decyzji", bedrag: "Kwota (np. € 1.234,56)", uiterste_betaaldatum: "Termin płatności", antwoordadres: "Adres Belastingdienst" },
    months: "Liczba rat", first: "Data pierwszej raty", monthly: "Rata miesięczna", s2: "Podsumowanie", sumAmount: "Kwota", sumMonths: "Liczba rat", sumMonthly: "Rata",
    confirm: "Potwierdzam, że dane są prawidłowe.", notice: "Księgowy sprawdzi wniosek i pismo do Belastingdienst, zanim cokolwiek zostanie wysłane.", error: "Nie udało się zapisać. Spróbuj ponownie.",
  },
  nl: {
    s0: "Upload de aanslag of brief van de Belastingdienst", s0Hint: "PDF, JPG of PNG, tot 15 MB.", reading: "Document wordt uitgelezen…", unreadable: "Het document kon niet worden uitgelezen. Vul de gegevens zelf in.",
    demo: "Voorbeeldgegevens (uitlezen met AI staat nog niet aan). Controleer en pas aan.", fileError: "Dit bestand wordt niet ondersteund of is te groot.",
    s1: "Controleer de gegevens en kies de termijnen",
    f: { naam_op_aanslag: "Naam", adres_op_aanslag: "Adres", postcode_plaats_op_aanslag: "Postcode en plaats", belastingsoort: "Soort belasting", belastingjaar: "Jaar", aanslagnummer: "Aanslagnummer", bedrag: "Bedrag (bijv. € 1.234,56)", uiterste_betaaldatum: "Uiterste betaaldatum", antwoordadres: "Adres Belastingdienst" },
    months: "Aantal termijnen", first: "Datum eerste termijn", monthly: "Per maand", s2: "Overzicht", sumAmount: "Bedrag", sumMonths: "Termijnen", sumMonthly: "Per termijn",
    confirm: "Ik bevestig dat de gegevens kloppen.", notice: "De boekhouder controleert de aanvraag en de brief aan de Belastingdienst voordat er iets wordt verstuurd.", error: "Opslaan is niet gelukt. Probeer het opnieuw.",
  },
};
const ORDER = ["naam_op_aanslag", "adres_op_aanslag", "postcode_plaats_op_aanslag", "belastingsoort", "belastingjaar", "aanslagnummer", "bedrag", "uiterste_betaaldatum", "antwoordadres"] as const;
const toNumber = (v: string) => Number(v.replace(/[^\d,]/g, "").replace(",", ".")) || 0;

export function DebtWizard() {
  const { t, locale } = useLocale();
  const x = TEXT[locale];
  const href = useHref();
  const router = useRouter();
  const userId = useUserId();
  const [step, setStep] = useState(0);
  const [a, setA] = useState<A>(EMPTY);
  const [file, setFile] = useState<{ pathname: string; name: string; type: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [quality, setQuality] = useState<{ onzeker: string[]; slecht: boolean }>({ onzeker: [], slecht: false });
  const [months, setMonths] = useState(6);
  const [first, setFirst] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saveError, setSaveError] = useState(false);

  async function onFile(f: File | undefined) {
    if (!f || !userId) return;
    if (!UPLOAD_TYPES.includes(f.type) || f.size > UPLOAD_MAX_BYTES) return setNote(x.fileError);
    setNote(x.reading);
    setBusy(true);
    try {
      const r = await upload(`jaaropgaven/${userId}/${safeName(f.name)}`, f, { access: "private", handleUploadUrl: "/api/upload" });
      const uploaded = { pathname: r.pathname, name: f.name, type: f.type };
      setFile(uploaded);
      const g = await leesAanslag({ pathname: r.pathname, type: f.type });
      if (g.ok) {
        setA({ ...EMPTY, ...g.assessment });
        setQuality({ onzeker: g.onzeker, slecht: g.slecht });
        setNote(!g.readable ? x.unreadable : g.demo ? x.demo : "");
      } else setNote(x.unreadable);
      setStep(1);
    } catch {
      setNote(x.fileError);
    }
    setBusy(false);
  }

  const bedrag = toNumber(a.bedrag);
  const valid = bedrag > 0;
  const submit = async () => {
    if (step === 0) return file ? setStep(1) : undefined;
    if (step === 1) return valid ? setStep(2) : undefined;
    if (!confirmed) return;
    setSaveError(false);
    const r = await saveRegeling({ assessment: a, termijnen: months, eerste: first, onzeker: quality.onzeker, slecht: quality.slecht, file: file ?? undefined });
    if (!r.ok) return setSaveError(true);
    router.push(href("/account?tab=cases"));
    router.refresh();
  };

  return (
    <WizardShell title={t.debt.title} steps={t.debt.steps} step={step} saveLabel={t.debt.save} error={saveError ? x.error : undefined} onSubmit={submit} onBack={() => (step ? setStep(step - 1) : router.push(href("/")))}>
      {step === 0 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s0}</h2>
          <p className="text-muted-foreground">{x.s0Hint}</p>
          <Input type="file" accept=".pdf,.jpg,.jpeg,.png" disabled={busy || !userId} className="mt-4 h-auto py-3" aria-label={x.s0} onChange={(e) => { void onFile(e.target.files?.[0]); e.target.value = ""; }} />
          {note && <p role="status" className="mt-3 text-sm font-semibold text-navy">{note}</p>}
        </>
      )}
      {step === 1 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s1}</h2>
          {note && <p role="status" className="mb-2 text-sm font-semibold text-navy">{note}</p>}
          <div className="grid gap-x-4 sm:grid-cols-2">
            {ORDER.map((k) => (
              <Field key={k} label={x.f[k]} htmlFor={k}>
                <Input id={k} className="h-11" value={a[k]} onChange={(e) => setA({ ...a, [k]: e.target.value })} />
              </Field>
            ))}
          </div>
          <Field label={`${x.months}: ${months}`} htmlFor="months">
            <Slider id="months" aria-label={x.months} min={2} max={12} step={1} value={months} onValueChange={(n) => setMonths(Array.isArray(n) ? n[0] : n)} className="py-3" />
          </Field>
          <Field label={x.first} htmlFor="first">
            <Input id="first" type="date" className="h-11" value={first} onChange={(e) => setFirst(e.target.value)} />
          </Field>
          <div className="mt-3 rounded-xl border p-5">
            <p className="text-muted-foreground">{x.monthly}</p>
            <div className="text-4xl font-extrabold tracking-tight text-navy">{euro(locale, bedrag / months)}</div>
          </div>
        </>
      )}
      {step === 2 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s2}</h2>
          <div className="mt-3">
            <SummaryRow label={x.sumAmount} value={euro(locale, bedrag)} />
            <SummaryRow label={x.sumMonths} value={String(months)} />
            <SummaryRow label={x.sumMonthly} value={euro(locale, bedrag / months)} />
          </div>
          <label className="mt-4 flex items-center gap-3 text-sm font-semibold">
            <Checkbox checked={confirmed} onCheckedChange={(c) => setConfirmed(!!c)} required />
            {x.confirm}
          </label>
          <div className="my-5 border-l-[3px] border-brand-orange bg-muted px-4 py-3.5 text-xs text-muted-foreground">{x.notice}</div>
        </>
      )}
    </WizardShell>
  );
}
