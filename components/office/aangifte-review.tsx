"use client";

import { CheckCircle2Icon, ScanLineIcon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState, useTransition } from "react";
import { approveDossier, finishDossier, loadVelden, saveVelden, scanDocument } from "@/app/actions/aangifte-kantoor";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { useSidebar } from "@/components/ui/sidebar";
import { AlertTriangleIcon } from "lucide-react";
import type { Uitlezing } from "@/lib/aangifte";
import { cn } from "@/lib/utils";

export type ReviewFile = { id: string; name: string; type: string | null };

const SECTIES = [
  { id: "algemeen", velden: ["bsn", "naam", "geboortedatum"] },
  { id: "adres", velden: ["straat_huisnummer", "postcode_plaats"] },
  { id: "inkomen", velden: ["werkgever", "periode", "loon", "loonheffing"] },
] as const;

const STEP_MS = 2600;
/** Vanaf welke stap een blok zichtbaar is, en wie het invult (API of Podatnik). */
const REQ = { algemeen: 2, adres: 3, inkomen: 4 } as const;
const TAG = { algemeen: "API", adres: "API", inkomen: "Podatnik" } as const;

const TEXT = {
  pl: {
    stages: ["", "Podatnik czyta dokument…", "API: zakłada klienta (dane ogólne)…", "API: zakłada klienta (adres)…", "Podatnik: uzupełnia dochód…"],
    scan: "Skanuj dokument", scanning: "Dokument jest odczytywany…", unreadable: "Tego formatu nie da się odczytać. Uzupełnij dane ręcznie.", failed: "Odczyt się nie powiódł.",
    sections: { algemeen: "Ogólne", adres: "Adres", inkomen: "Dochód" },
    f: { bsn: "BSN", naam: "Imię i nazwisko", geboortedatum: "Data urodzenia", straat_huisnummer: "Ulica i numer", postcode_plaats: "Kod pocztowy i miejscowość", werkgever: "Pracodawca", periode: "Okres", loon: "Wynagrodzenie", loonheffing: "Zaliczka na podatek" },
    warnTitle: "Słabo czytelny dokument: sprawdź dokładnie", warnFields: "Wątpliwe pola (zaznaczone na żółto)", warnText: "Sprawdź wszystkie dane z oryginałem.", draft: "Do sprawdzenia", approved: "Zatwierdzone", sent: "Załatwione", approve: "Zatwierdź", finish: "Wpisano w Fiscaal Gemak i złożono", by: "przez", saved: "Zapisano",
  },
  nl: {
    stages: ["", "Podatnik leest het document uit…", "API: klant aanmaken (algemeen)…", "API: klant aanmaken (adres)…", "Podatnik: inkomen invullen…"],
    scan: "Scan document", scanning: "Document wordt uitgelezen…", unreadable: "Dit formaat kan niet worden uitgelezen. Vul de gegevens zelf in.", failed: "Uitlezen is niet gelukt.",
    sections: { algemeen: "Algemeen", adres: "Adres", inkomen: "Inkomen" },
    f: { bsn: "BSN", naam: "Naam", geboortedatum: "Geboortedatum", straat_huisnummer: "Straat en huisnummer", postcode_plaats: "Postcode en plaats", werkgever: "Werkgever", periode: "Periode", loon: "Loon", loonheffing: "Ingehouden loonheffing" },
    warnTitle: "Slecht leesbaar document: controleer extra goed", warnFields: "Twijfel bij (geel gemarkeerd)", warnText: "Vergelijk alle gegevens met het origineel.", draft: "Te controleren", approved: "Goedgekeurd", sent: "Afgehandeld", approve: "Goedkeuren", finish: "Ingevoerd in Fiscaal Gemak en ingediend", by: "door", saved: "Opgeslagen",
  },
};

export function AangifteReview({ files }: { files: ReviewFile[] }) {
  const file = files[0];
  const { locale } = useLocale();
  const x = TEXT[locale];
  const router = useRouter();
  const { setOpen } = useSidebar();
  const [uit, setUit] = useState<Uitlezing | null>(null);
  const velden = uit?.velden ?? null;
  const [status, setStatus] = useState("");
  const [by, setBy] = useState<string | null>(null);
  const [note, setNote] = useState("");
  // Scan-animatie: 1 = Podatnik leest, 2 = API algemeen, 3 = API adres, 4 = Podatnik inkomen, 5 = klaar (ook bij een eerder gescand document)
  const [stage, setStage] = useState(5);
  useEffect(() => {
    if (stage < 2 || stage >= 5) return;
    const id = setTimeout(() => setStage((n) => n + 1), STEP_MS);
    return () => clearTimeout(id);
  }, [stage]);
  const [pending, start] = useTransition();

  useEffect(() => {
    void loadVelden(file.id).then((r) => { setUit(r.uit); setStatus(r.status); setBy(r.approvedBy); if (r.uit) setOpen(false); });
  }, [file.id, setOpen]);

  const locked = status === "klaar" || status === "ingediend";
  const scan = () => {
    setOpen(false); // groot formulier: zijbalk inklappen
    setNote(x.scanning);
    setStage(1);
    start(async () => {
      const r = await scanDocument(file.id);
      if (!r.ok) { setStage(5); return setNote(x.failed); }
      setUit(r.uit);
      setNote(r.leesbaar ? "" : x.unreadable);
      setStage(2);
    });
  };
  const refresh = async () => { const r = await loadVelden(file.id); setStatus(r.status); setBy(r.approvedBy); router.refresh(); };

  return (
    <div>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-4">
        <p role="status" aria-live="polite" className="min-h-6 text-base font-bold text-navy">{stage < 5 ? x.stages[stage] : note}</p>
        {!velden && <Button type="button" disabled={pending} onClick={scan} className="h-12 gap-2 rounded-lg px-7 text-base font-bold"><ScanLineIcon className="size-5" />{x.scan}</Button>}
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <section aria-label={file.name} className="rounded-xl border bg-muted/30 p-5">
          <h2 className="mb-3 truncate text-lg font-extrabold">{file.name}{files.length > 1 ? ` (+${files.length - 1})` : ""}</h2>
          <div className="space-y-4">
            {files.map((f, i) => (
              <div key={f.id} className="mx-auto max-w-[640px] overflow-hidden rounded-md border bg-white shadow-sm">
                {f.type?.startsWith("image/") ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={`/api/jaaropgaaf/${f.id}`} alt={`${f.name} (${i + 1})`} className="block h-auto w-full" />
                ) : (
                  <object data={`/api/jaaropgaaf/${f.id}`} type={f.type ?? "application/pdf"} className="h-[780px] w-full" aria-label={f.name} />
                )}
              </div>
            ))}
          </div>
        </section>

        <section aria-label="Fiscaal Gemak" className="overflow-hidden rounded-xl border bg-background">
          <div className="flex items-center justify-between border-t-4 border-brand-orange px-5 pt-4 pb-3">
            <h2 className="text-lg font-extrabold">Fiscaal Gemak</h2>
            {velden && (
              <span className={cn("flex items-center gap-1.5 text-sm font-bold", locked ? "text-success" : "text-muted-foreground")}>
                {locked && <CheckCircle2Icon className="size-4" />}
                {status === "ingediend" ? x.sent : locked ? `${x.approved}${by ? ` ${x.by} ${by}` : ""}` : x.draft}
              </span>
            )}
          </div>
          <div className="space-y-4 border-t bg-muted/40 p-5">
            {uit && !locked && (uit.leesbaarheid !== "goed" || uit.onzeker.length > 0) && (
              <div role="alert" className="flex gap-3 rounded-lg border border-amber-400 bg-amber-50 p-4 text-sm text-amber-950">
                <AlertTriangleIcon className="mt-0.5 size-5 shrink-0" />
                <div>
                  <p className="font-bold">{x.warnTitle}</p>
                  <p>{uit.onzeker.length ? `${x.warnFields}: ${uit.onzeker.map((k) => x.f[k]).join(", ")}.` : x.warnText}</p>
                </div>
              </div>
            )}
            {SECTIES.map((s) => (
              <fieldset key={s.id} className="rounded-lg border bg-background p-4">
                <legend className="flex items-center gap-2 px-1 text-xs font-extrabold tracking-wider text-navy uppercase">
                  {x.sections[s.id]}
                  {uit && stage >= REQ[s.id] && <span className={cn("rounded px-2 py-0.5 text-[10px] font-bold normal-case", TAG[s.id] === "API" ? "bg-navy/10 text-navy" : "bg-brand-orange/15 text-brand-orange")}>{TAG[s.id]}</span>}
                </legend>
                <div className="grid gap-3 sm:grid-cols-2">
                  {s.velden.map((k) => (
                    <label key={k} className="block text-sm">
                      <span className="text-xs font-semibold text-muted-foreground">{x.f[k]}</span>
                      <input
                        value={stage >= REQ[s.id] ? velden?.[k] ?? "" : ""}
                        disabled={!velden}
                        readOnly={locked || stage < 5}
                        onChange={(e) => uit && setUit({ ...uit, velden: { ...uit.velden, [k]: e.target.value }, onzeker: uit.onzeker.filter((o) => o !== k) })}
                        onBlur={() => { if (uit && !locked) void saveVelden(file.id, uit); }}
                        className={cn("mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm", velden?.[k] && !uit?.onzeker.includes(k) && "border-success/50 bg-success/5", uit?.onzeker.includes(k) && "border-amber-500 bg-amber-50", locked && "bg-muted/40")}
                      />
                    </label>
                  ))}
                </div>
              </fieldset>
            ))}
            {velden && stage >= 5 && (
              <div className="flex flex-wrap justify-end gap-3">
                {!locked && <Button type="button" disabled={pending} onClick={() => start(async () => { if (uit) { const r = await approveDossier(file.id, uit); if (r.ok) await refresh(); } })} className="h-11 rounded-lg px-6 font-bold">{x.approve}</Button>}
                {status === "klaar" && <Button type="button" variant="outline" disabled={pending} onClick={() => start(async () => { const r = await finishDossier(file.id); if (r.ok) await refresh(); })} className="h-11 rounded-lg px-6 font-bold">{x.finish}</Button>}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
