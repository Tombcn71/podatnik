"use client";

import { CheckCircle2Icon, FileTextIcon, PlayIcon, RotateCcwIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useState, type ReactNode } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Gegevens uit het voorbeeld van de aanslag (T A H Langen, Emmen) en een fictief klantprofiel. */
const PERSON = { bsn: "123456782", voorletters: "T.A.H.", achternaam: "Langen", geboortedatum: "12-04-1991", straat: "Sint Gerardusstraat", huisnummer: "149", postcode: "7826CD", plaats: "Emmen" };
const CHILD = { aantal: "1", naam: "Zofia Kowalska", geboortedatum: "02-06-2019" };
const AANSLAG = { nummer: "2501.21.207.H.16.01", loonheffing: "2065", verschuldigd: "976", teruggave: "1089" };

const STEP_MS = 2600; // rustig tempo: elke stap blijft even staan
const LAST = 7;

const TEXT = {
  pl: {
    left: "Decyzja podatkowa klienta",
    start: "Start demo", again: "Od nowa", file: "aanslag-2023.png",
    stages: ["", "Klient wgrywa dokument…", "Podatnik odczytuje dokument…", "API: zakłada klienta (dane ogólne)…", "API: zakłada klienta (adres)…", "Podatnik: uzupełnia dzieci…", "Podatnik: uzupełnia decyzję 2023…", "Gotowe. Księgowy sprawdza i składa zeznanie."],
    uploaded: "Wgrano",
  },
  nl: {
    left: "Aanslag van de klant",
    start: "Start demo", again: "Opnieuw", file: "aanslag-2023.png",
    stages: ["", "Klant uploadt het document…", "Podatnik leest het document uit…", "API: klant aanmaken (algemeen)…", "API: klant aanmaken (adres)…", "Podatnik: kinderen invullen…", "Podatnik: aanslag 2023 invullen…", "Klaar. De boekhouder controleert en dient in."],
    uploaded: "Geüpload",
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
      <span className={cn("mt-1 flex h-9 items-center justify-between gap-2 rounded-md border bg-background px-2.5 text-sm text-foreground transition-colors duration-500", ok && "border-success/50 bg-success/5")}>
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
  const [stage, setStage] = useState(0);

  useEffect(() => {
    if (stage < 1 || stage >= LAST) return;
    const id = setTimeout(() => setStage((n) => n + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [stage]);

  const read = stage >= 2;
  const general = stage >= 3;
  const address = stage >= 4;
  const children = stage >= 5;
  const aanslag = stage >= 6;
  const ok = stage >= LAST;
  const api = "bg-navy/10 text-navy";
  const pod = "bg-brand-orange/15 text-brand-orange";

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <p role="status" aria-live="polite" className="min-h-6 text-base font-bold text-navy">{x.stages[stage]}</p>
        {stage === 0 ? (
          <Button type="button" onClick={() => setStage(1)} className="h-12 gap-2 rounded-lg px-7 text-base font-bold"><PlayIcon className="size-5" />{x.start}</Button>
        ) : (
          <Button type="button" variant="outline" onClick={() => setStage(0)} className="h-11 gap-2 rounded-lg px-5 font-semibold"><RotateCcwIcon className="size-4" />{x.again}</Button>
        )}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* LINKS: de aanslag van de Belastingdienst */}
        <section aria-label={x.left} className="rounded-xl border bg-muted/30 p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">{x.left}</h2>
            {stage >= 1 && <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-success"><FileTextIcon className="size-4" />{x.file} · {stage >= 2 ? x.uploaded : "…"}</span>}
          </div>
          <div className="relative mx-auto max-w-[560px] overflow-hidden rounded-md border bg-white shadow-sm">
            <Image src="/aanslagvoorbeeld.png" alt="Aanslag inkomstenbelasting (voorbeeld)" width={371} height={539} priority className={cn("block h-auto w-full transition-opacity duration-700", stage === 0 ? "opacity-60" : "opacity-100")} />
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
        </section>

        {/* RECHTS: voorbeeldformulier in de stijl van Fiscaal Gemak */}
        <section aria-label="Fiscaal Gemak" className="overflow-hidden rounded-xl border bg-background">
          <div className="border-t-4 border-exact px-5 pt-4 pb-3">
            <p className="text-[11px] font-bold uppercase tracking-wide text-muted-foreground">Voorbeeld, lijkt op Fiscaal Gemak</p>
            <h2 className="text-lg font-extrabold">Cliëntgegevens</h2>
          </div>
          <div className="space-y-4 border-t bg-exact-slate/40 p-5">
            <Box title="Algemeen" tag={general ? "API" : undefined} tagClass={api}>
              <Input label="BSN" value={general ? PERSON.bsn : ""} ok={ok} />
              <Input label="Voorletters" value={general ? PERSON.voorletters : ""} ok={ok} />
              <Input label="Achternaam" value={general ? PERSON.achternaam : ""} ok={ok} />
              <Input label="Geboortedatum" value={general ? PERSON.geboortedatum : ""} ok={ok} />
            </Box>
            <Box title="Adres" tag={address ? "API" : undefined} tagClass={api}>
              <Input label="Straat" value={address ? PERSON.straat : ""} ok={ok} />
              <Input label="Huisnummer" value={address ? PERSON.huisnummer : ""} ok={ok} />
              <Input label="Postcode" value={address ? PERSON.postcode : ""} ok={ok} />
              <Input label="Plaats" value={address ? PERSON.plaats : ""} ok={ok} />
            </Box>
            <Box title="Kinderen" tag={children ? "Podatnik" : undefined} tagClass={pod}>
              <Input label="Aantal kinderen" value={children ? CHILD.aantal : ""} ok={ok} />
              <Input label="Kind 1 – naam" value={children ? CHILD.naam : ""} ok={ok} />
              <Input label="Kind 1 – geboortedatum" value={children ? CHILD.geboortedatum : ""} ok={ok} />
            </Box>
            <Box title="Aanslag 2023" tag={aanslag ? "Podatnik" : undefined} tagClass={pod}>
              <Input label="Aanslagnummer" value={aanslag ? AANSLAG.nummer : ""} ok={ok} />
              <Input label="Loonheffing (€)" value={aanslag ? AANSLAG.loonheffing : ""} ok={ok} />
              <Input label="Verschuldigd IB en premie volksverzekeringen (€)" value={aanslag ? AANSLAG.verschuldigd : ""} ok={ok} />
              <Input label="Te ontvangen (€)" value={aanslag ? AANSLAG.teruggave : ""} ok={ok} />
            </Box>
            <div className="flex items-center justify-end">
              <span className={cn("rounded px-4 py-2 text-sm font-bold text-white transition-colors", ok ? "bg-exact" : "bg-exact/40")}>Opslaan</span>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
