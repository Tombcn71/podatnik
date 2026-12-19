"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { bekijkBrief, leesZaak, saveZaak } from "@/app/actions/zaak";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Slider } from "@/components/ui/slider";
import { PhotoInput } from "@/components/wizard/photo-input";
import { Field, WizardShell } from "@/components/wizard/wizard-shell";
import { euro } from "@/lib/format";
import { safeName, UPLOAD_MAX_BYTES, UPLOAD_TYPES } from "@/lib/upload";
import { useUserId } from "@/lib/use-user-id";
import { INSTANTIE_NAAM, soortById, velden, type Soort } from "@/lib/zaken";

type Page = { pathname: string; name: string; type: string };

const TEXT = {
  pl: {
    title: "Nowa sprawa", steps: ["Dokumenty", "Dane", "Zgoda"], save: "Wyślij",
    upBrief: "Wgraj list, który dostałeś", upDocs: "Wgraj dokumenty do tej sprawy", upHint: "PDF, JPG lub PNG, do 15 MB.", skip: "Dalej bez dokumentów",
    page: "Strona", pages: "Strony", remove: "Usuń", reading: "Czytamy dokument…", fileError: "Ten plik nie jest obsługiwany lub jest za duży.", unreadable: "Nie udało się odczytać dokumentu. Uzupełnij dane ręcznie.",
    extra: "Dokument jest słabo czytelny: sprawdź wszystkie dane bardzo dokładnie.",
    readTitle: "Przeczytaliśmy Twoje pismo", advised: "Polecamy", other: "Wybierz inną sprawę z listy",
    refund: "To jest zwrot (kwota do otrzymania), nie kwota do zapłaty. Raty i odroczenie nie są potrzebne.", chooseTitle: "Co chcesz zrobić z tym pismem?", from: "Pismo od", none: "Nie rozpoznajemy tego pisma. Wybierz sprawę z listy.", choose: "Wybierz",
    fieldsTitle: "Sprawdź dane", months: "Liczba rat", first: "Data pierwszej raty", monthly: "Rata miesięczna",
    consentTitle: "Zgoda", consent: (k: string) => `Upoważniam kancelarię Podatnik do załatwienia tej sprawy w moim imieniu w: ${k}.`, name: "Twoje imię i nazwisko (podpis)", agree: "Wyrażam zgodę.",
    notice: "Księgowy sprawdzi sprawę, zanim cokolwiek zostanie wysłane. Nie podajemy ani nie przechowujemy Twojego DigiD.", error: "Nie udało się zapisać. Spróbuj ponownie.",
  },
  nl: {
    title: "Nieuwe zaak", steps: ["Documenten", "Gegevens", "Toestemming"], save: "Versturen",
    upBrief: "Upload de brief die je hebt gekregen", upDocs: "Upload de documenten voor deze zaak", upHint: "PDF, JPG of PNG, tot 15 MB.", skip: "Verder zonder documenten",
    page: "Pagina", pages: "Pagina's", remove: "Verwijderen", reading: "Document wordt uitgelezen…", fileError: "Dit bestand wordt niet ondersteund of is te groot.", unreadable: "Het document kon niet worden uitgelezen. Vul de gegevens zelf in.",
    extra: "Het document is slecht leesbaar: controleer alle gegevens extra goed.",
    readTitle: "We hebben je brief gelezen", advised: "Aanbevolen", other: "Kies zelf een andere zaak uit de lijst",
    refund: "Dit is een teruggave (geld dat je krijgt) en geen bedrag om te betalen. Een betalingsregeling of uitstel is niet nodig.", chooseTitle: "Wat wil je met deze brief doen?", from: "Brief van", none: "We herkennen deze brief niet. Kies een zaak uit de lijst.", choose: "Kies",
    fieldsTitle: "Controleer de gegevens", months: "Aantal termijnen", first: "Datum eerste termijn", monthly: "Per maand",
    consentTitle: "Toestemming", consent: (k: string) => `Ik geef het kantoor van Podatnik toestemming om deze zaak namens mij te regelen bij: ${k}.`, name: "Je naam (als handtekening)", agree: "Ik geef toestemming.",
    notice: "De boekhouder controleert de zaak voordat er iets wordt verstuurd. We vragen of bewaren je DigiD niet.", error: "Opslaan is niet gelukt. Probeer het opnieuw.",
  },
};
const toNumber = (v: string) => Number(v.replace(/[^\d,]/g, "").replace(",", ".")) || 0;

export function ZaakWizard({ soortId }: { soortId?: string }) {
  const { locale } = useLocale();
  const x = TEXT[locale];
  const href = useHref();
  const router = useRouter();
  const userId = useUserId();
  const [soort, setSoort] = useState<Soort | undefined>(soortId ? soortById(soortId) : undefined);
  const [step, setStep] = useState(0);
  const [pages, setPages] = useState<Page[]>([]);
  const [vals, setVals] = useState<Record<string, string>>({});
  const [onzeker, setOnzeker] = useState<string[]>([]);
  const [slecht, setSlecht] = useState(false);
  const [samenvatting, setSamenvatting] = useState("");
  const [refund, setRefund] = useState(false);
  const [opties, setOpties] = useState<string[] | null>(null);
  const [instantieNaam, setInstantieNaam] = useState("");
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState("");
  const [months, setMonths] = useState(6);
  const [first, setFirst] = useState("");
  const [naam, setNaam] = useState("");
  const [agree, setAgree] = useState(false);
  const [saveError, setSaveError] = useState(false);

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

  async function next0() {
    setBusy(true);
    setNote(x.reading);
    if (!soort) {
      const g = await bekijkBrief({ pages, locale });
      if (g.ok) {
        setVals(g.uit.velden);
        setOnzeker(g.uit.onzeker);
        setSlecht(g.uit.slecht);
        setSamenvatting(g.samenvatting);
        setInstantieNaam(g.instantie in INSTANTIE_NAAM ? INSTANTIE_NAAM[g.instantie as keyof typeof INSTANTIE_NAAM][locale] : "");
        setRefund(g.teruggave);
        setOpties(g.teruggave ? g.opties.filter((id) => !/betalingsregeling|uitstel/.test(id)) : g.opties);
        setNote(g.uit.slecht || g.uit.onzeker.length ? x.extra : "");
      } else {
        setOpties([]);
        setNote(x.unreadable);
      }
    } else {
      const g = await leesZaak({ soort: soort.id, pages });
      if (g.ok) {
        setVals(g.uit.velden);
        setOnzeker(g.uit.onzeker);
        setSlecht(g.uit.slecht);
        setNote(!g.readable ? x.unreadable : g.uit.slecht || g.uit.onzeker.length ? x.extra : "");
      }
    }
    setBusy(false);
    setStep(1);
  }

  const bedrag = toNumber(vals.bedrag ?? "");
  const submit = async () => {
    if (step === 0) return pages.length || soort?.type === "aanvraag" ? void next0() : undefined;
    if (step === 1) {
      if (!soort) return;
      return setStep(2);
    }
    if (!soort || !agree || naam.trim().length < 2) return;
    setSaveError(false);
    const r = await saveZaak({ soort: soort.id, velden: vals, onzeker, slecht, termijnen: months, eerste: first, toestemming: { naam, akkoord: agree }, pages });
    if (!r.ok) return setSaveError(true);
    router.push(href("/account?tab=cases"));
    router.refresh();
  };

  const choose = (id: string) => {
    const s = soortById(id);
    if (!s) return;
    if (s.link) return router.push(href(s.link));
    setSoort(s);
  };

  return (
    <WizardShell title={soort ? soort.titel[locale] : x.title} steps={x.steps} step={step} saveLabel={x.save} error={saveError ? x.error : undefined} onSubmit={submit} onBack={() => (step ? setStep(step - 1) : router.push(href("/zaak")))}>
      {step === 0 && (
        <>
          <h2 className="text-2xl font-extrabold">{soort ? x.upDocs : x.upBrief}</h2>
          <p className="text-muted-foreground">{soort ? soort.uitleg[locale] : x.upHint}</p>
          <div className="mt-4"><PhotoInput more={pages.length > 0} disabled={busy || !userId} onFiles={(fs) => onFile(fs[0])} /></div>
          {note && <p role="status" className="mt-3 text-sm font-semibold text-navy">{note}</p>}
          {pages.length > 0 && (
            <ul className="mt-4 divide-y rounded-lg border text-sm" aria-label={x.pages}>
              {pages.map((p, i) => (
                <li key={p.pathname} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="min-w-0 break-all">{x.page} {i + 1}: {p.name}</span>
                  <button type="button" className="shrink-0 text-xs font-bold underline" onClick={() => setPages((all) => all.filter((q) => q.pathname !== p.pathname))}>{x.remove}</button>
                </li>
              ))}
            </ul>
          )}
          {soort?.type === "aanvraag" && pages.length === 0 && <Button type="button" variant="outline" disabled={busy} onClick={() => void next0()} className="mt-4 h-11 rounded-lg px-6 font-bold">{x.skip}</Button>}
        </>
      )}

      {step === 1 && !soort && (
        <>
          <h2 className="text-2xl font-extrabold">{x.readTitle}</h2>
          <div className="mt-3 rounded-xl border p-4">
            {instantieNaam && <p className="text-sm"><span className="text-muted-foreground">{x.from}:</span> <b>{instantieNaam}</b></p>}
            {samenvatting && <p className="mt-2 text-[15px]">{samenvatting}</p>}
          </div>
          {refund && <p role="alert" className="mt-3 rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm font-semibold text-amber-950">{x.refund}</p>}
          {note && <p role="status" className="mt-2 text-sm font-semibold text-navy">{note}</p>}
          <h3 className="mt-6 text-lg font-extrabold">{(opties?.length ?? 0) > 0 ? x.chooseTitle : x.none}</h3>
          <div className="mt-3 grid gap-3">
            {(opties ?? []).map((id, i) => { const s = soortById(id); return s ? (
              <button key={id} type="button" onClick={() => choose(id)} className="rounded-xl border-2 p-4 text-left hover:border-navy">
                {i === 0 && <span className="mb-1 inline-block rounded-full bg-brand-orange/15 px-2.5 py-0.5 text-xs font-bold text-brand-orange">{x.advised}</span>}
                <b className="block">{s.titel[locale]}</b><span className="text-sm text-muted-foreground">{INSTANTIE_NAAM[s.instantie][locale]} · {s.uitleg[locale]}</span>
              </button>
            ) : null; })}
            <Button type="button" variant="outline" onClick={() => router.push(href("/zaak"))} className="h-11 justify-start rounded-xl px-4 font-bold">{x.other}</Button>
          </div>
        </>
      )}

      {step === 1 && soort && (
        <>
          <h2 className="text-2xl font-extrabold">{x.fieldsTitle}</h2>
          {note && <p role="status" className="mb-2 text-sm font-semibold text-navy">{note}</p>}
          <div className="grid gap-x-4 sm:grid-cols-2">
            {velden(soort).map((f) => (
              <Field key={f.key} label={f[locale]} htmlFor={f.key}>
                <Input id={f.key} className={`h-11 ${onzeker.includes(f.key) ? "border-amber-500 bg-amber-50" : ""}`} value={vals[f.key] ?? ""} onChange={(e) => { setVals({ ...vals, [f.key]: e.target.value }); setOnzeker(onzeker.filter((k) => k !== f.key)); }} />
              </Field>
            ))}
          </div>
          {soort.termijnen && (
            <>
              <Field label={`${x.months}: ${months}`} htmlFor="months">
                <Slider id="months" aria-label={x.months} min={2} max={12} step={1} value={months} onValueChange={(n) => setMonths(Array.isArray(n) ? n[0] : n)} className="py-3" />
              </Field>
              <Field label={x.first} htmlFor="first"><Input id="first" type="date" className="h-11" value={first} onChange={(e) => setFirst(e.target.value)} /></Field>
              <div className="mt-3 rounded-xl border p-5"><p className="text-muted-foreground">{x.monthly}</p><div className="text-4xl font-extrabold tracking-tight text-navy">{euro(locale, bedrag / months)}</div></div>
            </>
          )}
        </>
      )}

      {step === 2 && soort && (
        <>
          <h2 className="text-2xl font-extrabold">{x.consentTitle}</h2>
          <p className="mt-2">{x.consent(INSTANTIE_NAAM[soort.instantie][locale])}</p>
          <Field label={x.name} htmlFor="naam"><Input id="naam" className="h-11" value={naam} onChange={(e) => setNaam(e.target.value)} /></Field>
          <label className="mt-2 flex items-center gap-3 text-sm font-semibold"><Checkbox checked={agree} onCheckedChange={(c) => setAgree(!!c)} required />{x.agree}</label>
          <div className="my-5 border-l-[3px] border-brand-orange bg-muted px-4 py-3.5 text-xs text-muted-foreground">{x.notice}</div>
        </>
      )}
    </WizardShell>
  );
}
