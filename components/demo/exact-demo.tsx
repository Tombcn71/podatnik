"use client";

import { CheckCircle2Icon, RotateCcwIcon, UploadIcon } from "lucide-react";
import Image from "next/image";
import { useRef, useState, type ReactNode } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Gegevens uit het voorbeeld van de aanslag (T A H Langen, Emmen) en een fictief klantprofiel. */
const PERSON = { bsn: "123456782", voorletters: "T.A.H.", achternaam: "Langen", geboortedatum: "12-04-1991", straat: "Sint Gerardusstraat", huisnummer: "149", postcode: "7826CD", plaats: "Emmen" };
const CHILD = { aantal: "1", naam: "Zofia Kowalska", geboortedatum: "02-06-2019" };
const AANSLAG = { nummer: "2501.21.207.H.16.01", loonheffing: "2065", verschuldigd: "976", teruggave: "1089" };

const TEXT = {
  pl: {
    left: "Decyzja podatkowa klienta", leftSub: "Przykład decyzji (aanslag) z Belastingdienst. Klient wgrywa dokument, Podatnik go odczytuje.", profile: "Z profilu klienta",
    person: "Dane osobowe", address: "Adres", children: "Dzieci", payslip: "Jaaropgaaf 2025",
    upload: "Wgraj dokument", sample: "Użyj przykładu", uploaded: "Wgrano",
    f: { bsn: "BSN", voorletters: "Inicjały", achternaam: "Nazwisko", geboortedatum: "Data urodzenia", straat: "Ulica", huisnummer: "Numer", postcode: "Kod pocztowy", plaats: "Miejscowość", aantal: "Liczba dzieci", kind: "Dziecko 1, imię", kindGeb: "Dziecko 1, data urodzenia", werkgever: "Pracodawca", loon: "Wynagrodzenie (€)", heffing: "Pobrany podatek (€)" },
    steps: ["Wgraj dokument", "Utwórz klienta przez API", "Uzupełnij resztę (Podatnik)", "Sprawdź"],
    reset: "Od nowa", checked: "Sprawdzone przez księgowego",
  },
  nl: {
    left: "Aanslag van de klant", leftSub: "Voorbeeld van een aanslag van de Belastingdienst. De klant uploadt, Podatnik leest uit.", profile: "Uit het klantprofiel",
    person: "Persoon", address: "Adres", children: "Kinderen", payslip: "Jaaropgaaf 2025",
    upload: "Upload document", sample: "Gebruik voorbeeld", uploaded: "Geüpload",
    f: { bsn: "BSN", voorletters: "Voorletters", achternaam: "Achternaam", geboortedatum: "Geboortedatum", straat: "Straat", huisnummer: "Huisnummer", postcode: "Postcode", plaats: "Plaats", aantal: "Aantal kinderen", kind: "Kind 1 – naam", kindGeb: "Kind 1 – geboortedatum", werkgever: "Werkgever", loon: "Loon (€)", heffing: "Ingehouden loonheffing (€)" },
    steps: ["Upload document", "Klant aanmaken via API", "Rest invullen (Podatnik)", "Controleer"],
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

function Mark({ className }: { className: string }) {
  return <span aria-hidden="true" className={cn("pointer-events-none absolute rounded-sm bg-yellow-300/50 mix-blend-multiply", className)} />;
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
              {!read && <button type="button" onClick={() => { setFileName("aanslag-2023.png"); setStep(1); }} className="text-sm font-semibold underline">{x.sample}</button>}
            </div>
          </div>
          {read && <p className="mb-3 text-sm font-semibold text-success">{x.uploaded}: {fileName}</p>}

          <div className="relative mx-auto max-w-[560px] overflow-hidden rounded-md border bg-white shadow-sm">
            <Image src="/aanslagvoorbeeld.png" alt="Aanslag inkomstenbelasting (voorbeeld)" width={371} height={539} priority className="block h-auto w-full" />
            {read && (
              <>
                <Mark className="top-[16%] left-[11%] h-[8%] w-[36%]" />
                <Mark className="top-[37.2%] left-[11%] h-[2.6%] w-[52%]" />
                <Mark className="top-[48.2%] left-[11%] h-[2.2%] w-[69%]" />
                <Mark className="top-[50.6%] left-[11%] h-[2.2%] w-[69%]" />
                <Mark className="top-[53%] left-[11%] h-[2.2%] w-[69%]" />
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
            <Box title="Aanslag 2023" tag={pod ? "Podatnik" : undefined} tagClass="bg-brand-orange/15 text-brand-orange">
              <Input label="Aanslagnummer" value={pod ? AANSLAG.nummer : ""} ok={ok} />
              <Input label="Loonheffing (€)" value={pod ? AANSLAG.loonheffing : ""} ok={ok} />
              <Input label="Verschuldigd IB en premie volksverzekeringen (€)" value={pod ? AANSLAG.verschuldigd : ""} ok={ok} />
              <Input label="Te ontvangen (€)" value={pod ? AANSLAG.teruggave : ""} ok={ok} />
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
