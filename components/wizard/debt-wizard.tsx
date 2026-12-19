"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { leesAanslag, saveRegeling } from "@/app/actions/regeling";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { PhotoInput } from "@/components/wizard/photo-input";
import { Slider } from "@/components/ui/slider";
import { Field, SummaryRow, WizardShell } from "@/components/wizard/wizard-shell";
import { euro } from "@/lib/format";
import { safeName, UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/lib/upload";
import { useUserId } from "@/lib/use-user-id";

type A = Record<"aanslagnummer" | "belastingsoort" | "belastingjaar" | "bedrag" | "dagtekening" | "uiterste_betaaldatum" | "naam_op_aanslag" | "adres_op_aanslag" | "postcode_plaats_op_aanslag" | "antwoordadres", string>;
const EMPTY: A = { aanslagnummer: "", belastingsoort: "", belastingjaar: "", bedrag: "", dagtekening: "", uiterste_betaaldatum: "", naam_op_aanslag: "", adres_op_aanslag: "", postcode_plaats_op_aanslag: "", antwoordadres: "" };

const TEXT = {
  pl: {
    refund: "To jest zwrot podatku, nie kwota do zapłaty. Nie trzeba prosić o raty. Wgraj inny dokument (decyzję z kwotą do zapłaty).", page: "Strona", pagesTitle: "Strony listu", remove: "Usuń", checkExtra: "Dokument jest słabo czytelny: sprawdź wszystkie dane bardzo dokładnie.",
    s0: "Wgraj decyzję lub pismo z Belastingdienst", s0Hint: "PDF, JPG lub PNG, do 15 MB.", reading: "Odczytujemy dokument…", unreadable: "Nie udało się odczytać dokumentu. Uzupełnij dane ręcznie.",
    demo: "Przykładowe dane (odczyt AI jeszcze nie jest włączony). Sprawdź i popraw.", fileError: "Ten plik nie jest obsługiwany lub jest za duży.",
    s1: "Sprawdź dane i wybierz raty",
    f: { naam_op_aanslag: "Imię i nazwisko", adres_op_aanslag: "Adres", postcode_plaats_op_aanslag: "Kod pocztowy i miejscowość", belastingsoort: "Rodzaj podatku", belastingjaar: "Rok", aanslagnummer: "Numer decyzji", bedrag: "Kwota (np. € 1.234,56)", uiterste_betaaldatum: "Termin płatności", antwoordadres: "Adres Belastingdienst" },
    months: "Liczba rat", first: "Data pierwszej raty", monthly: "Rata miesięczna", s2: "Podsumowanie", sumAmount: "Kwota", sumMonths: "Liczba rat", sumMonthly: "Rata",
    confirm: "Potwierdzam, że dane są prawidłowe.", notice: "Księgowy sprawdzi wniosek i pismo do Belastingdienst, zanim cokolwiek zostanie wysłane.", error: "Nie udało się zapisać. Spróbuj ponownie.",
  },
  nl: {
    refund: "Dit is een teruggave en geen bedrag om te betalen. Een betalingsregeling is niet nodig. Upload een ander document (een aanslag met een bedrag om te betalen).", page: "Pagina", pagesTitle: "Pagina's van de brief", remove: "Verwijderen", checkExtra: "Het document is slecht leesbaar: controleer alle gegevens extra goed.",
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
  const [pages, setPages] = useState<{ pathname: string; name: string; type: string }[]>([]);
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [quality, setQuality] = useState<{ onzeker: string[]; slecht: boolean }>({ onzeker: [], slecht: false });
  const [refund, setRefund] = useState(false);
  const [months, setMonths] = useState(6);
  const [first, setFirst] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [saveError, setSaveError] = useState(false);

  /** Elke foto of elk bestand wordt meteen geüpload en is één pagina van de brief. */
  async function onFile(f: File | undefined) {
    if (!f || !userId) return;
    if (!UPLOAD_TYPES.includes(f.type) || f.size > UPLOAD_MAX_BYTES) return setNote(x.fileError);
    setNote("");
    setBusy(true);
    try {
      const r = await upload(`jaaropgaven/${userId}/${safeName(f.name)}`, f, { access: "private", handleUploadUrl: "/api/upload" });
      setPages((p) => [...p, { pathname: r.pathname, name: f.name, type: f.type }]);
    } catch {
      setNote(x.fileError);
    }
    setBusy(false);
  }

  /** Alle pagina's samen uitlezen en door naar de gegevens. */
  async function readAll() {
    setNote(x.reading);
    setBusy(true);
    const g = await leesAanslag({ pages });
    if (g.ok) {
      setA({ ...EMPTY, ...g.assessment });
      setQuality({ onzeker: g.onzeker, slecht: g.slecht });
      setRefund(g.teruggave);
      setNote(!g.readable ? x.unreadable : g.demo ? x.demo : g.slecht || g.onzeker.length ? x.checkExtra : "");
    } else setNote(x.unreadable);
    setBusy(false);
    setStep(1);
  }

  const bedrag = toNumber(a.bedrag);
  const valid = bedrag > 0 && !refund;
  const submit = async () => {
    if (step === 0) return pages.length && !busy ? void readAll() : undefined;
    if (step === 1) return valid ? setStep(2) : undefined;
    if (!confirmed) return;
    setSaveError(false);
    const r = await saveRegeling({ assessment: a, termijnen: months, eerste: first, onzeker: quality.onzeker, slecht: quality.slecht, pages });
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
          <div className="mt-4"><PhotoInput more={pages.length > 0} disabled={busy || !userId} onFiles={(fs) => onFile(fs[0])} /></div>
          {pages.length > 0 && (
            <ul className="mt-4 divide-y rounded-lg border text-sm" aria-label={x.pagesTitle}>
              {pages.map((p, i) => (
                <li key={p.pathname} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="min-w-0 break-all">{x.page} {i + 1}: {p.name}</span>
                  <button type="button" className="shrink-0 text-xs font-bold underline" onClick={() => setPages((all) => all.filter((q) => q.pathname !== p.pathname))}>{x.remove}</button>
                </li>
              ))}
            </ul>
          )}
          {note && <p role="status" className="mt-3 text-sm font-semibold text-navy">{note}</p>}
        </>
      )}
      {step === 1 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s1}</h2>
          {note && <p role="status" className="mb-2 text-sm font-semibold text-navy">{note}</p>}
          {refund && <p role="alert" className="mb-3 rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm font-semibold text-amber-950">{x.refund}</p>}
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
