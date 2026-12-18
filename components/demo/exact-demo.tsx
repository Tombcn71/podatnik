"use client";

import { CheckCircle2Icon, RotateCcwIcon, UploadIcon } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Fictieve voorbeeldgegevens (dezelfde als het oude testformulier). */
const PERSON = { bsn: "123456782", voorletters: "M.", achternaam: "Kowalski", geboortedatum: "12-04-1991", straat: "Spoorstraat", huisnummer: "14", postcode: "5911KJ", plaats: "Venlo" };
const CHILD = { aantal: "1", naam: "Zofia Kowalska", geboortedatum: "02-06-2019" };
const INCOME = { werkgever: "OTTO Work Force", loon: "29870", loonheffing: "4405" };

const TEXT = {
  pl: {
    left: "Jaaropgaaf klienta", leftSub: "Oficjalny wzór Belastingdienst. Klient wgrywa dokument, Podatnik go odczytuje.", profile: "Z profilu klienta",
    person: "Dane osobowe", address: "Adres", children: "Dzieci", payslip: "Jaaropgaaf 2025",
    upload: "Wgraj jaaropgaaf", sample: "Użyj przykładu", uploaded: "Wgrano",
    f: { bsn: "BSN", voorletters: "Inicjały", achternaam: "Nazwisko", geboortedatum: "Data urodzenia", straat: "Ulica", huisnummer: "Numer", postcode: "Kod pocztowy", plaats: "Miejscowość", aantal: "Liczba dzieci", kind: "Dziecko 1, imię", kindGeb: "Dziecko 1, data urodzenia", werkgever: "Pracodawca", loon: "Wynagrodzenie (€)", heffing: "Pobrany podatek (€)" },
    steps: ["Wgraj jaaropgaaf", "Utwórz klienta przez API", "Uzupełnij resztę (Podatnik)", "Sprawdź"],
    reset: "Od nowa", checked: "Sprawdzone przez księgowego",
  },
  nl: {
    left: "Jaaropgaaf van de klant", leftSub: "Officieel model van de Belastingdienst. De klant uploadt, Podatnik leest uit.", profile: "Uit het klantprofiel",
    person: "Persoon", address: "Adres", children: "Kinderen", payslip: "Jaaropgaaf 2025",
    upload: "Upload jaaropgaaf", sample: "Gebruik voorbeeld", uploaded: "Geüpload",
    f: { bsn: "BSN", voorletters: "Voorletters", achternaam: "Achternaam", geboortedatum: "Geboortedatum", straat: "Straat", huisnummer: "Huisnummer", postcode: "Postcode", plaats: "Plaats", aantal: "Aantal kinderen", kind: "Kind 1 – naam", kindGeb: "Kind 1 – geboortedatum", werkgever: "Werkgever", loon: "Loon (€)", heffing: "Ingehouden loonheffing (€)" },
    steps: ["Upload jaaropgaaf", "Klant aanmaken via API", "Rest invullen (Podatnik)", "Controleer"],
    reset: "Opnieuw", checked: "Gecontroleerd door de boekhouder",
  },
} as const;

function Box({ title, tag, tagClass, children }: { title: string; tag?: string; tagClass?: string; children: ReactNode }) {
  return (
    <fieldset className="rounded-lg border bg-background p-4">
      <legend className="flex items-center gap-2 px-2 text-sm font-bold">
        {title}
        {tag && <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-extrabold tracking-wide uppercase", tagClass)}>{tag}</span>}
      </legend>
      <div className="grid gap-x-4 gap-y-3 sm:grid-cols-2">{children}</div>
    </fieldset>
  );
}

function Input({ label, value, ok }: { label: string; value: string; ok?: boolean }) {
  return (
    <label className="block text-xs text-muted-foreground">
      {label}
      <span className={cn("mt-1 flex h-9 items-center justify-between gap-2 rounded-md border bg-background px-2.5 text-sm text-foreground", ok && "border-success/50 bg-success/5")}>
        <span className="truncate">{value || " "}</span>
        {ok && value && <CheckCircle2Icon className="size-4 shrink-0 text-success" aria-hidden="true" />}
      </span>
    </label>
  );
}

function Fill({ className, v, mark }: { className: string; v: string; mark?: boolean }) {
  return (
    <span className={cn("absolute flex h-[1.9%] items-center rounded-sm px-[0.8%] text-[1.7cqw] font-semibold whitespace-nowrap text-navy", mark ? "bg-brand-orange/25 ring-1 ring-brand-orange" : "bg-navy/5", className)}>{v}</span>
  );
}

export function ExactDemo() {
  const { locale } = useLocale();
  const x = TEXT[locale];
  const [step, setStep] = useState(0); // 0 start · 1 geüpload · 2 API klaar · 3 Podatnik klaar · 4 gecontroleerd
  const file = useRef<HTMLInputElement>(null);
  const [fileName, setFileName] = useState("");

  const api = step >= 2;
  const pod = step >= 3;
  const ok = step >= 4;
  const read = step >= 1;
  const next = () => setStep((s) => Math.min(4, s + 1));
  const reset = () => { setStep(0); setFileName(""); };

  return (
    <div>
      <div className="grid gap-6 xl:grid-cols-2">
        {/* LINKS: het echte Model jaaropgaaf van de Belastingdienst */}
        <section aria-label={x.left} className="rounded-xl border bg-muted/30 p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-lg font-extrabold">{x.left}</h2>
              <p className="text-sm text-muted-foreground">{x.leftSub}</p>
            </div>
            <div className="flex items-center gap-3">
              <input ref={file} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label={x.upload} onChange={(e) => { const f = e.target.files?.[0]; if (f) { setFileName(f.name); setStep((s) => Math.max(s, 1)); } }} />
              <Button type="button" onClick={() => file.current?.click()} disabled={read} className="h-10 gap-2 rounded-lg px-4 font-bold"><UploadIcon className="size-4" />{x.upload}</Button>
              {!read && <button type="button" onClick={() => { setFileName("jaaropgaaf-2025.pdf"); setStep(1); }} className="text-sm font-semibold underline">{x.sample}</button>}
            </div>
          </div>
          {read && <p className="mb-3 text-sm font-semibold text-success">{x.uploaded}: {fileName}</p>}

          <div className="@container relative mx-auto max-w-[640px] overflow-hidden rounded-md border bg-white shadow-sm">
            <Image src="/model-jaaropgaaf.png" alt="Model jaaropgaaf (Belastingdienst)" width={1075} height={1521} priority className="block h-auto w-full" />
            {read && (
              <>
                <Fill className="top-[14.5%] left-[34%] w-[60%]" v="Marek Kowalski" />
                <Fill className="top-[17.3%] left-[34%] w-[20%]" v={PERSON.bsn} />
                <Fill className="top-[24.4%] left-[34%] w-[60%]" v={INCOME.werkgever} />
                <Fill className="top-[34.6%] left-[13%] w-[17%]" v={`€ ${INCOME.loon}`} mark />
                <Fill className="top-[34.6%] left-[34%] w-[17%]" v={`€ ${INCOME.loonheffing}`} mark />
                <Fill className="top-[34.6%] left-[54.6%] w-[17%]" v="€ 2.110" />
                <Fill className="top-[34.6%] left-[76%] w-[17%]" v="€ 1.589" />
                <Fill className="top-[43.4%] left-[13%] w-[17%]" v="€ 1.040" />
                <Fill className="top-[43.4%] left-[34%] w-[17%]" v="€ 1.620" />
              </>
            )}
          </div>
          <p className="mt-3 text-xs text-muted-foreground">{x.profile}: {PERSON.geboortedatum} · {PERSON.straat} {PERSON.huisnummer}, {PERSON.postcode} {PERSON.plaats} · {CHILD.naam} ({CHILD.geboortedatum})</p>
        </section>

        {/* RECHTS: voorbeeldformulier in de stijl van Fiscaal Gemak */}
        <section aria-label="Fiscaal Gemak" className="overflow-hidden rounded-xl border bg-background">
          <div className="border-t-4 border-exact px-5 pt-4 pb-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Voorbeeld, lijkt op Fiscaal Gemak</p>
            <h2 className="text-lg font-extrabold">Cliëntgegevens</h2>
          </div>
          <div className="space-y-4 border-t bg-exact-slate/40 p-5">
            <Box title="Algemeen" tag={api ? "API" : undefined} tagClass="bg-navy/10 text-navy">
              <Input label="BSN" value={api ? PERSON.bsn : ""} ok={ok} />
              <Input label="Voorletters" value={api ? PERSON.voorletters : ""} ok={ok} />
              <Input label="Achternaam" value={api ? PERSON.achternaam : ""} ok={ok} />
              <Input label="Geboortedatum" value={api ? PERSON.geboortedatum : ""} ok={ok} />
            </Box>
            <Box title="Adres" tag={api ? "API" : undefined} tagClass="bg-navy/10 text-navy">
              <Input label="Straat" value={api ? PERSON.straat : ""} ok={ok} />
              <Input label="Huisnummer" value={api ? PERSON.huisnummer : ""} ok={ok} />
              <Input label="Postcode" value={api ? PERSON.postcode : ""} ok={ok} />
              <Input label="Plaats" value={api ? PERSON.plaats : ""} ok={ok} />
            </Box>
            <Box title="Kinderen" tag={pod ? "Podatnik" : undefined} tagClass="bg-brand-orange/15 text-brand-orange">
              <Input label="Aantal kinderen" value={pod ? CHILD.aantal : ""} ok={ok} />
              <Input label="Kind 1 – naam" value={pod ? CHILD.naam : ""} ok={ok} />
              <Input label="Kind 1 – geboortedatum" value={pod ? CHILD.geboortedatum : ""} ok={ok} />
            </Box>
            <Box title="Inkomen 2025" tag={pod ? "Podatnik" : undefined} tagClass="bg-brand-orange/15 text-brand-orange">
              <Input label="Naam werkgever" value={pod ? INCOME.werkgever : ""} ok={ok} />
              <Input label="Loon (€)" value={pod ? INCOME.loon : ""} ok={ok} />
              <Input label="Ingehouden loonheffing (€)" value={pod ? INCOME.loonheffing : ""} ok={ok} />
            </Box>
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm font-semibold text-success">{ok && x.checked}</p>
              <span className={cn("rounded px-4 py-2 text-sm font-bold text-white", pod ? "bg-exact" : "bg-exact/40")}>Opslaan</span>
            </div>
          </div>
        </section>
      </div>

      <div className="mt-6 flex items-center justify-between gap-4">
        <p className="text-sm text-muted-foreground">{step < 4 ? `${step + 1} / 4` : ""}</p>
        <div className="flex items-center gap-3">
          {step > 0 && (
            <Button type="button" variant="ghost" onClick={reset} className="h-11 gap-2 rounded-lg px-4 font-semibold"><RotateCcwIcon className="size-4" />{x.reset}</Button>
          )}
          {step >= 1 && step < 4 && <Button type="button" onClick={next} className="h-11 rounded-lg px-6 font-bold">{x.steps[step]}</Button>}
        </div>
      </div>
    </div>
  );
}
