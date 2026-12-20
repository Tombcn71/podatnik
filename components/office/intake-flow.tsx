"use client";

import { CheckCircle2Icon, FileTextIcon, ScanLineIcon, UploadIcon } from "lucide-react";
import Image from "next/image";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { cn } from "@/lib/utils";

/** Gegevens uit het voorbeeld van de aanslag (T A H Langen, Emmen) en een fictief klantprofiel. */
const PERSON = { bsn: "123456782", voorletters: "T.A.H.", achternaam: "Langen", geboortedatum: "12-04-1991", straat: "Sint Gerardusstraat", huisnummer: "149", postcode: "7826CD", plaats: "Emmen" };
const CHILD = { aantal: "1", naam: "Zofia Kowalska", geboortedatum: "02-06-2019" };
const AANSLAG = { loonheffing: "2065", teruggave: "1089" };

const STEP_MS = 2600; // rustig tempo: elke stap blijft even staan
const LAST = 7;
const SAVED = 8;

const TEXT = {
  pl: {
    left: "Decyzja podatkowa klienta",
    upload: "Wgraj dokument", scan: "Skanuj dokument",
    stages: ["", "Klient wgrywa dokument…", "Podatnik odczytuje dokument…", "API: zakłada klienta (dane ogólne)…", "API: zakłada klienta (adres)…", "Podatnik: uzupełnia dzieci…", "Podatnik: uzupełnia decyzję 2023…", "Sprawdź dane i kliknij Opslaan.", "Zapisano w Fiscaal Gemak. Dossier gotowe do złożenia."],
    uploaded: "Wgrano",
  },
  nl: {
    left: "Aanslag van de klant",
    upload: "Document uploaden", scan: "Scan document",
    stages: ["", "Klant uploadt het document…", "Podatnik leest het document uit…", "API: klant aanmaken (algemeen)…", "API: klant aanmaken (adres)…", "Podatnik: kinderen invullen…", "Podatnik: aanslag 2023 invullen…", "Controleer de gegevens en klik op Opslaan.", "Opgeslagen in Fiscaal Gemak. Dossier staat klaar om in te dienen."],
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
  return <span aria-hidden="true" className={cn("pointer-events-none absolute rounded-sm bg-yellow-300/50 ring-1 ring-yellow-500/60", className)} />;
}

export type IntakeFile = { id: string; name: string; type: string | null };

export function IntakeFlow({ file }: { file?: IntakeFile }) {
  const { locale } = useLocale();
  const x = TEXT[locale];
  const { setOpen } = useSidebar();
  const [stage, setStage] = useState(0);
  const [fileName, setFileName] = useState("");
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (stage < 1 || stage >= LAST) return;
    const id = setTimeout(() => setStage((n) => n + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [stage]);

  const busy = stage >= 1 && stage < LAST;
  const read = stage >= 2;
  const general = stage >= 3;
  const address = stage >= 4;
  const children = stage >= 5;
  const aanslag = stage >= 6;
  const ok = stage >= LAST;
  const saved = stage >= SAVED;
  const api = "bg-navy/10 text-navy";
  const pod = "bg-brand-orange/15 text-brand-orange";

  function begin(name: string) {
    setFileName(name);
    setOpen(false); // groot formulier: zijbalk inklappen
    setStage(1);
  }

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <p role="status" aria-live="polite" className="min-h-6 text-base font-bold text-navy">{x.stages[stage]}</p>
        <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label={x.upload} onChange={(e) => { const f = e.target.files?.[0]; if (f) begin(f.name); e.target.value = ""; }} />
        <Button type="button" disabled={busy} onClick={() => (file ? begin(file.name) : input.current?.click())} className="h-12 gap-2 rounded-lg px-7 text-base font-bold">{file ? <ScanLineIcon className="size-5" /> : <UploadIcon className="size-5" />}{file ? x.scan : x.upload}</Button>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        {/* LINKS: het document van de klant */}
        <section aria-label={x.left} className="rounded-xl border bg-muted/30 p-5">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-extrabold">{x.left}</h2>
            {stage >= 1 && <span className="inline-flex max-w-[60%] items-center gap-1.5 truncate text-sm font-semibold text-success"><FileTextIcon className="size-4 shrink-0" /><span className="truncate">{fileName}</span></span>}
          </div>
          {file ? (
            <div className={cn("mx-auto max-w-[560px] overflow-hidden rounded-md border bg-white shadow-sm transition-opacity duration-700", stage === 0 ? "opacity-60" : "opacity-100")}>
              {file.type?.startsWith("image/") ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={`/api/jaaropgaaf/${file.id}`} alt={file.name} className="block h-auto w-full" />
              ) : (
                <object data={`/api/jaaropgaaf/${file.id}`} type={file.type ?? "application/pdf"} className="h-[720px] w-full" aria-label={file.name} />
              )}
            </div>
          ) : (
          <div className="relative mx-auto max-w-[560px] overflow-hidden rounded-md border bg-white shadow-sm">
            <Image src="/aanslagvoorbeeld.png" alt="Aanslag inkomstenbelasting" width={371} height={539} priority unoptimized className={cn("block h-auto w-full transition-opacity duration-700", stage === 0 ? "opacity-40" : "opacity-100")} />
            {read && (
              <>
                <Mark className="top-[16%] left-[11%] h-[8%] w-[36%]" />
                <Mark className="top-[37.2%] left-[11%] h-[2.6%] w-[52%]" />
                <Mark className="top-[48.2%] left-[11%] h-[2.2%] w-[69%]" />
                <Mark className="top-[53%] left-[11%] h-[2.2%] w-[69%]" />
              </>
            )}
          </div>
          )}
        </section>

        {/* RECHTS: Fiscaal Gemak */}
        <section aria-label="Fiscaal Gemak" className="overflow-hidden rounded-xl border bg-background">
          <div className="border-t-4 border-brand-orange px-5 pt-4 pb-3">
            <h2 className="text-lg font-extrabold">Fiscaal Gemak</h2>
          </div>
          <div className="space-y-4 border-t bg-muted/40 p-5">
            <Box title="Algemeen" tag={general ? "API" : undefined} tagClass={api}>
              <Input label="BSN" value={general ? PERSON.bsn : ""} ok={ok} />
              <Input label="Naam" value={general ? `${PERSON.voorletters} ${PERSON.achternaam}` : ""} ok={ok} />
              <Input label="Geboortedatum" value={general ? PERSON.geboortedatum : ""} ok={ok} />
            </Box>
            <Box title="Adres" tag={address ? "API" : undefined} tagClass={api}>
              <Input label="Straat en huisnummer" value={address ? `${PERSON.straat} ${PERSON.huisnummer}` : ""} ok={ok} />
              <Input label="Postcode en plaats" value={address ? `${PERSON.postcode} ${PERSON.plaats}` : ""} ok={ok} />
            </Box>
            <Box title="Kinderen" tag={children ? "Podatnik" : undefined} tagClass={pod}>
              <Input label="Kind 1" value={children ? `${CHILD.naam} · ${CHILD.geboortedatum}` : ""} ok={ok} />
            </Box>
            <Box title="Aanslag 2023" tag={aanslag ? "Podatnik" : undefined} tagClass={pod}>
              <Input label="Loonheffing (€)" value={aanslag ? AANSLAG.loonheffing : ""} ok={ok} />
              <Input label="Te ontvangen (€)" value={aanslag ? AANSLAG.teruggave : ""} ok={ok} />
            </Box>
            <div className="flex items-center justify-end">
              <button type="button" disabled={!ok || saved} onClick={() => setStage(SAVED)} className={cn("inline-flex items-center gap-2 rounded px-5 py-2.5 text-sm font-bold text-white transition-colors", ok && !saved ? "bg-navy hover:bg-navy/90" : "bg-navy/40", saved && "bg-success")}>{saved && <CheckCircle2Icon className="size-4" />}{saved ? "Opgeslagen" : "Opslaan"}</button>
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
