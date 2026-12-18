"use client";

import { CheckCircle2Icon, FileTextIcon, RotateCcwIcon, ShieldCheckIcon, UploadCloudIcon } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type Tab = "client" | "children" | "income";
type Source = "api" | "podatnik";

/** Voorbeeldgegevens (nagespeeld, geen echte uitlezing). Eerst wat de API doet, daarna wat Podatnik erbij doet. */
const FIELDS: { id: string; tab: Tab; source: Source; label: string; value: string }[] = [
  { id: "voorletters", tab: "client", source: "api", label: "Voorletters", value: "M." },
  { id: "achternaam", tab: "client", source: "api", label: "Achternaam", value: "Kowalski" },
  { id: "geboortedatum", tab: "client", source: "api", label: "Geboortedatum", value: "12-04-1991" },
  { id: "bsn", tab: "client", source: "api", label: "BSN", value: "123456782" },
  { id: "straat", tab: "client", source: "api", label: "Straat en nummer", value: "Spoorstraat 14" },
  { id: "plaats", tab: "client", source: "api", label: "Postcode en plaats", value: "5911 KJ Venlo" },
  { id: "childName", tab: "children", source: "podatnik", label: "Naam kind", value: "Zofia Kowalska" },
  { id: "childBirth", tab: "children", source: "podatnik", label: "Geboortedatum kind", value: "02-06-2019" },
  { id: "employer", tab: "income", source: "podatnik", label: "Werkgever", value: "OTTO Work Force" },
  { id: "period", tab: "income", source: "podatnik", label: "Periode", value: "01-01 t/m 31-12" },
  { id: "wage", tab: "income", source: "podatnik", label: "Loon", value: "€ 29.870" },
  { id: "tax", tab: "income", source: "podatnik", label: "Loonheffing", value: "€ 4.405" },
];
const PAUSE = 10; // ticks rust tussen twee velden
const LENGTHS = FIELDS.map((f) => f.value.length + PAUSE);
const TOTAL = LENGTHS.reduce((a, b) => a + b, 0);
const TICK_MS = 85;
const READ_MS = 1300;
const REFUND = "€ 840";

type Phase = 0 | 1 | 2 | 3 | 4; // 0 start, 1 uitlezen, 2 invullen, 3 klaar, 4 gecontroleerd

export function ExactDemo() {
  const { t } = useLocale();
  const d = t.office.demo;
  const [phase, setPhase] = useState<Phase>(0);
  const [read, setRead] = useState(0);
  const [tick, setTick] = useState(0);
  const [fileName, setFileName] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (phase !== 1) return;
    if (read >= 5) {
      const id = setTimeout(() => setPhase(2), 1100);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setRead((n) => n + 1), READ_MS);
    return () => clearTimeout(id);
  }, [phase, read]);

  useEffect(() => {
    if (phase !== 2) return;
    if (tick >= TOTAL) {
      const id = setTimeout(() => setPhase(3), 900);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setTick((n) => n + 1), TICK_MS);
    return () => clearTimeout(id);
  }, [phase, tick]);

  function start(name = "") {
    setFileName(name);
    setRead(0);
    setTick(0);
    setPhase(1);
  }
  function reset() {
    setPhase(0);
    setRead(0);
    setTick(0);
    setFileName("");
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) start(f.name);
  }

  const rows = FIELDS.map((f, i) => {
    const offset = LENGTHS.slice(0, i).reduce((a, b) => a + b, 0);
    const n = phase >= 3 ? f.value.length : phase === 2 ? Math.max(0, Math.min(f.value.length, tick - offset)) : 0;
    const active = phase === 2 && tick >= offset && tick < offset + f.value.length;
    return { ...f, text: f.value.slice(0, n), done: n === f.value.length, active };
  });
  const current = rows.find((r) => r.active) ?? rows.filter((r) => r.text.length > 0).at(-1);
  const tab: Tab = phase >= 3 ? "income" : current?.tab ?? "client";
  const apiDone = rows.filter((r) => r.source === "api").every((r) => r.done);
  const podatnikDone = rows.every((r) => r.done);
  const apiNow = phase === 2 && !apiDone;
  const podNow = phase === 2 && apiDone && !podatnikDone;

  const extracted: [string, string][] = [
    [d.fields.employer, "OTTO Work Force"],
    [d.fields.period, "01-01 t/m 31-12"],
    [d.fields.wage, "€ 29.870"],
    [d.fields.tax, "€ 4.405"],
    [d.fields.child, "Zofia Kowalska · 02-06-2019"],
  ];
  const stepState = (n: number) => {
    const done = n === 1 ? phase >= 1 : n === 2 ? phase >= 2 : n === 3 ? apiDone && phase >= 2 : n === 4 ? phase >= 3 : phase >= 4;
    const now = n === 2 ? phase === 1 : n === 3 ? apiNow : n === 4 ? podNow : n === 5 ? phase === 3 : false;
    return { done, now };
  };

  return (
    <section className="overflow-hidden rounded-2xl border bg-background" aria-label={d.title}>
      <div className="flex items-start gap-4 border-b p-5">
        <ol className="grid flex-1 grid-cols-5 gap-2" aria-label="Stappen">
          {d.steps.map((label, i) => {
            const { done, now } = stepState(i + 1);
            const api = i === 2;
            return (
              <li key={label} className="min-w-0">
                <div className={cn("h-1.5 rounded-full transition-colors duration-500", done ? "bg-success" : now ? (api ? "bg-navy" : "bg-brand-orange") : "bg-muted")} />
                <p className={cn("mt-2 truncate text-[11px] font-bold uppercase tracking-wide", done ? "text-success" : now ? (api ? "text-navy" : "text-brand-orange") : "text-muted-foreground")}>{i + 1}. {label}</p>
              </li>
            );
          })}
        </ol>
        {phase > 0 && (
          <Button type="button" variant="outline" size="icon" onClick={reset} aria-label={d.reset} className="size-9 shrink-0 rounded-lg">
            <RotateCcwIcon className="size-4" />
          </Button>
        )}
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* LINKS: upload en uitlezen */}
        <div className="border-b bg-muted/40 p-5 lg:border-r lg:border-b-0">
          {phase === 0 ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              className={cn("flex min-h-80 flex-col items-center justify-center rounded-xl border-2 border-dashed bg-background p-6 text-center transition-colors", drag ? "border-navy bg-navy/5" : "border-input")}
            >
              <UploadCloudIcon className="size-10 text-navy" aria-hidden="true" />
              <button type="button" onClick={() => input.current?.click()} className="mt-3 text-base font-bold underline">{d.drop}</button>
              <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label={d.drop} onChange={(e) => { const f = e.target.files?.[0]; if (f) start(f.name); }} />
              <Button type="button" onClick={() => start("jaaropgaaf-2025.pdf")} className="mt-5 h-11 rounded-lg px-5 font-bold">{d.sample}</Button>
            </div>
          ) : (
            <div>
              <div className="relative overflow-hidden rounded-xl border bg-background p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground"><FileTextIcon className="size-4" /><span className="truncate">{fileName || "jaaropgaaf-2025.pdf"}</span></div>
                <div className="space-y-2" aria-hidden="true">
                  {["w-9/12", "w-11/12", "w-6/12", "w-10/12", "w-5/12", "w-11/12", "w-7/12"].map((w, i) => <div key={i} className={cn("h-2 rounded bg-muted", w)} />)}
                </div>
                {phase === 1 && <div aria-hidden="true" className="animate-demo-scan pointer-events-none absolute inset-x-0 h-12 bg-gradient-to-b from-transparent via-brand-orange/25 to-transparent" />}
              </div>
              <dl className="mt-4 divide-y rounded-xl border bg-background text-sm">
                {extracted.map(([k, v], i) => (
                  <div key={k} className={cn("flex items-center justify-between gap-3 px-4 py-2.5 transition-opacity duration-500", i < read ? "opacity-100" : "opacity-0")}>
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="flex items-center gap-2 text-right font-semibold">{v}<CheckCircle2Icon className="size-4 shrink-0 text-success" aria-hidden="true" /></dd>
                  </div>
                ))}
              </dl>
              {phase >= 3 && (
                <div className="mt-4 rounded-xl border border-brand-orange/40 bg-brand-orange/5 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{d.fields.refund}</p>
                  <p className="text-3xl font-extrabold tracking-tight text-navy">{REFUND}</p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* RECHTS: voorbeeldscherm in de stijl van Fiscaal Gemak */}
        <div className="bg-exact-slate/60 p-3 md:p-5">
          <div className="overflow-hidden rounded-xl border bg-background shadow-lg shadow-black/5">
            <div className="flex items-center gap-2 border-b bg-muted/60 px-4 py-2.5">
              <span className="size-2.5 rounded-full bg-[#ff5f57]" /><span className="size-2.5 rounded-full bg-[#febc2e]" /><span className="size-2.5 rounded-full bg-[#28c840]" />
              <div className="ml-3 flex-1 truncate rounded-md bg-background px-3 py-1 text-xs text-muted-foreground">Fiscaal Gemak · Aangifte inkomstenbelasting 2025</div>
            </div>
            <div className="flex items-center justify-between border-t-4 border-exact bg-background px-4 py-3">
              <p className="text-base font-extrabold">Fiscaal Gemak</p>
              <span className="rounded bg-exact-soft px-2 py-1 text-[10px] font-extrabold uppercase tracking-wide text-exact">{d.badge}</span>
            </div>
            <div className="grid grid-cols-[110px_1fr] sm:grid-cols-[150px_1fr]">
              <nav aria-label="Voorbeeldmenu" className="space-y-1 border-r bg-exact-slate/70 p-3 text-xs font-semibold">
                {["Cliënten", "Aangiften", "Werkprogramma", "Rapportages"].map((n, i) => (
                  <div key={n} className={cn("rounded px-2.5 py-2", i === 0 ? "bg-background font-extrabold text-exact shadow-sm" : "text-foreground/70")}>{n}</div>
                ))}
              </nav>
              <div className="min-w-0 p-4">
                <p className="truncate text-xs text-muted-foreground">Cliënten › {rows[1].done ? "Kowalski, M." : "Nieuwe cliënt"} › IB 2025</p>
                <div className="mt-3 flex gap-1 overflow-x-auto border-b text-xs font-bold" role="tablist">
                  {([["client", "Cliënt"], ["children", "Kinderen"], ["income", "Loon en loonheffing"]] as [Tab, string][]).map(([k, l]) => (
                    <div key={k} role="tab" aria-selected={tab === k} className={cn("-mb-px border-b-2 px-3 py-2 whitespace-nowrap", tab === k ? "border-exact text-exact" : "border-transparent text-muted-foreground")}>{l}</div>
                  ))}
                </div>
                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {rows.filter((r) => r.tab === tab).map((r) => (
                    <Field key={r.id} label={r.label} value={r.text} source={r.source} typing={r.active} done={r.done} checked={phase === 4} />
                  ))}
                </div>
                <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4">
                  <p className="text-xs font-bold text-success">{phase === 4 && <span className="inline-flex items-center gap-1.5"><ShieldCheckIcon className="size-4" />{d.checked}</span>}</p>
                  <div className="flex gap-2">
                    <span className="rounded border px-3 py-1.5 text-xs font-bold text-muted-foreground">Annuleren</span>
                    <span className={cn("rounded px-3 py-1.5 text-xs font-bold text-white transition-colors", phase >= 3 ? "bg-exact" : "bg-exact/40")}>Opslaan</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {phase === 3 && (
            <div className="mt-4 flex justify-end">
              <Button type="button" onClick={() => setPhase(4)} className="h-11 gap-2 rounded-lg px-6 font-bold"><ShieldCheckIcon className="size-4" />{d.check}</Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Field({ label, value, source, typing, done, checked }: { label: string; value: string; source: Source; typing: boolean; done: boolean; checked: boolean }) {
  const { t } = useLocale();
  const d = t.office.demo;
  const api = source === "api";
  const started = value.length > 0;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-bold text-muted-foreground">{label}</p>
        {started && <span className={cn("shrink-0 rounded px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide uppercase", api ? "bg-navy/10 text-navy" : "bg-brand-orange/15 text-brand-orange")}>{api ? d.tagApi : d.tagPodatnik}</span>}
      </div>
      <div
        className={cn(
          "flex h-9 items-center justify-between gap-2 rounded border px-2.5 text-sm transition-colors",
          !started && "bg-muted/40",
          typing && (api ? "border-navy bg-navy/5 ring-2 ring-navy/25" : "border-brand-orange bg-brand-orange/5 ring-2 ring-brand-orange/30"),
          done && !typing && (api ? "border-navy/40 bg-navy/5" : "border-brand-orange/50 bg-brand-orange/5"),
          checked && "border-success/60 bg-success/5",
        )}
      >
        <span className="truncate font-semibold">{value}{typing && <span className={cn("ml-px inline-block h-4 w-0.5 translate-y-0.5 animate-pulse", api ? "bg-navy" : "bg-brand-orange")} />}</span>
        {checked && <CheckCircle2Icon className="size-4 shrink-0 text-success" aria-hidden="true" />}
      </div>
    </div>
  );
}
