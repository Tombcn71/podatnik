"use client";

import { CheckCircle2Icon, FileTextIcon, Loader2Icon, PlayIcon, RotateCcwIcon, ShieldCheckIcon, SparklesIcon, UploadCloudIcon } from "lucide-react";
import { useEffect, useRef, useState, type DragEvent } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

/** Voorbeeldgegevens (nagespeeld, geen echte uitlezing). */
const DATA = {
  employer: "OTTO Work Force",
  period: "01-01 t/m 31-12",
  wage: "€ 29.870",
  tax: "€ 4.405",
  childName: "Zofia Kowalska",
  childBirth: "02-06-2019",
  refund: "€ 840",
};

type Phase = 0 | 1 | 2 | 3 | 4 | 5;
type Tab = "client" | "children" | "income";

/** Velden die tijdens stap 4 worden ingetypt, in volgorde. */
const TYPED: { id: string; tab: Tab; label: string; value: string }[] = [
  { id: "childName", tab: "children", label: "Naam kind", value: DATA.childName },
  { id: "childBirth", tab: "children", label: "Geboortedatum", value: DATA.childBirth },
  { id: "employer", tab: "income", label: "Werkgever", value: DATA.employer },
  { id: "period", tab: "income", label: "Periode", value: DATA.period },
  { id: "wage", tab: "income", label: "Loon", value: DATA.wage },
  { id: "tax", tab: "income", label: "Loonheffing", value: DATA.tax },
];
const TOTAL = TYPED.reduce((n, f) => n + f.value.length, 0);

const CLIENT_FIELDS: [string, string][] = [
  ["Voorletters", "M."],
  ["Achternaam", "Kowalski"],
  ["Geboortedatum", "12-04-1991"],
  ["Straat en nummer", "Spoorstraat 14"],
  ["Postcode en plaats", "5911 KJ Venlo"],
  ["BSN", "•••• ••• 82"],
];

export function ExactDemo() {
  const { t } = useLocale();
  const d = t.office.demo;
  const [phase, setPhase] = useState<Phase>(0);
  const [read, setRead] = useState(0);
  const [apiDone, setApiDone] = useState(false);
  const [typed, setTyped] = useState(0);
  const [fileName, setFileName] = useState("");
  const [drag, setDrag] = useState(false);
  const input = useRef<HTMLInputElement>(null);

  // Stap 2: uitlezen
  useEffect(() => {
    if (phase !== 1) return;
    if (read >= 5) {
      const id = setTimeout(() => setPhase(2), 700);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setRead((n) => n + 1), 650);
    return () => clearTimeout(id);
  }, [phase, read]);

  // Stap 3: klant via API
  useEffect(() => {
    if (phase !== 2) return;
    const a = setTimeout(() => setApiDone(true), 1400);
    const b = setTimeout(() => setPhase(3), 2200);
    return () => { clearTimeout(a); clearTimeout(b); };
  }, [phase]);

  // Stap 4: velden invullen
  useEffect(() => {
    if (phase !== 3) return;
    if (typed >= TOTAL) {
      const id = setTimeout(() => setPhase(4), 600);
      return () => clearTimeout(id);
    }
    const id = setTimeout(() => setTyped((n) => n + 1), 32);
    return () => clearTimeout(id);
  }, [phase, typed]);

  function start(name = "") {
    setFileName(name);
    setRead(0);
    setApiDone(false);
    setTyped(0);
    setPhase(1);
  }
  function reset() {
    setPhase(0);
    setRead(0);
    setApiDone(false);
    setTyped(0);
    setFileName("");
  }
  function onDrop(e: DragEvent) {
    e.preventDefault();
    setDrag(false);
    const f = e.dataTransfer.files?.[0];
    if (f) start(f.name);
  }

  // Waar staat de cursor?
  const progress = TYPED.map((f, i) => {
    const offset = TYPED.slice(0, i).reduce((n, g) => n + g.value.length, 0);
    const n = Math.max(0, Math.min(f.value.length, typed - offset));
    const active = phase === 3 && typed >= offset && typed < offset + f.value.length;
    return { ...f, text: f.value.slice(0, n), done: n === f.value.length, active };
  });
  const current = progress.find((f) => f.active);
  const tab: Tab = phase >= 4 ? "income" : current?.tab ?? (phase === 3 ? "children" : "client");
  const filled = (id: string) => progress.find((f) => f.id === id)!;

  const extracted: [string, string][] = [
    [d.fields.employer, DATA.employer],
    [d.fields.period, DATA.period],
    [d.fields.wage, DATA.wage],
    [d.fields.tax, DATA.tax],
    [d.fields.child, `${DATA.childName} · ${DATA.childBirth}`],
  ];

  const status = phase === 1 ? d.reading : phase === 2 ? (apiDone ? d.apiDone : d.apiRunning) : phase === 3 ? d.filling : phase >= 4 ? d.done : "";

  return (
    <section className="overflow-hidden rounded-2xl border bg-background" aria-labelledby="demo-title">
      <div className="border-b p-5 md:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="max-w-3xl">
            <h2 id="demo-title" className="text-2xl font-extrabold md:text-3xl">{d.title}<span className="text-brand-orange">.</span></h2>
            <p className="mt-2 text-muted-foreground">{d.intro}</p>
          </div>
          {phase > 0 && (
            <Button type="button" variant="outline" onClick={reset} className="h-10 gap-2 rounded-lg px-4 text-xs font-bold">
              <RotateCcwIcon className="size-4" />{d.reset}
            </Button>
          )}
        </div>

        <ol className="mt-6 grid grid-cols-5 gap-2" aria-label="Stappen">
          {d.steps.map((label, i) => {
            const n = i + 1;
            const done = phase > n || (n === 5 && phase === 5);
            const now = phase === n || (n === 4 && phase === 4) ;
            return (
              <li key={label} className="min-w-0">
                <div className={cn("h-1.5 rounded-full", done ? "bg-success" : now ? "bg-navy" : "bg-muted")} />
                <p className={cn("mt-2 truncate text-[11px] font-bold uppercase tracking-wide", done ? "text-success" : now ? "text-navy" : "text-muted-foreground")}>{n}. {label}</p>
              </li>
            );
          })}
        </ol>
        <p role="status" aria-live="polite" className="mt-3 flex h-5 items-center gap-2 text-sm font-semibold text-navy">
          {phase >= 1 && phase <= 3 && <Loader2Icon className="size-4 animate-spin" />}
          {phase >= 4 && <CheckCircle2Icon className="size-4 text-success" />}
          {status}
        </p>
      </div>

      <div className="grid gap-3 border-b bg-background p-5 md:grid-cols-3 md:p-6">
        {([["api", "border-navy/30 bg-navy/5", "text-navy"], ["podatnik", "border-brand-orange/50 bg-brand-orange/5", "text-brand-orange"], ["office", "border-success/40 bg-success/5", "text-success"]] as const).map(([k, box, tag]) => (
          <div key={k} className={cn("rounded-xl border p-4", box)}>
            <p className="text-sm font-extrabold">{d.who[k].title}</p>
            <p className={cn("text-[11px] font-extrabold tracking-wide uppercase", tag)}>{d.who[k].tag}</p>
            <ul className="mt-3 space-y-1.5 text-sm">
              {d.who[k].items.map((i) => (
                <li key={i} className="flex gap-2"><CheckCircle2Icon className={cn("mt-0.5 size-4 shrink-0", tag)} aria-hidden="true" />{i}</li>
              ))}
            </ul>
          </div>
        ))}
      </div>

      <div className="grid gap-0 lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)]">
        {/* LINKS: Podatnik */}
        <div className="border-b bg-muted/40 p-5 md:p-6 lg:border-r lg:border-b-0">
          {phase === 0 ? (
            <div
              onDragOver={(e) => { e.preventDefault(); setDrag(true); }}
              onDragLeave={() => setDrag(false)}
              onDrop={onDrop}
              className={cn("flex min-h-72 flex-col items-center justify-center rounded-xl border-2 border-dashed bg-background p-6 text-center transition-colors", drag ? "border-navy bg-navy/5" : "border-input")}
            >
              <UploadCloudIcon className="size-10 text-navy" aria-hidden="true" />
              <button type="button" onClick={() => input.current?.click()} className="mt-3 text-base font-bold underline">{d.drop}</button>
              <input ref={input} type="file" accept=".pdf,.jpg,.jpeg,.png" className="sr-only" aria-label={d.drop} onChange={(e) => { const f = e.target.files?.[0]; if (f) start(f.name); }} />
              <p className="mt-2 max-w-xs text-xs text-muted-foreground">{d.dropHint}</p>
              <Button type="button" onClick={() => start("jaaropgaaf-2025.pdf")} className="mt-5 h-11 gap-2 rounded-lg px-5 font-bold">
                <PlayIcon className="size-4" />{d.sample}
              </Button>
            </div>
          ) : (
            <div>
              <div className="relative overflow-hidden rounded-xl border bg-background p-5">
                <div className="mb-3 flex items-center gap-2 text-xs font-semibold text-muted-foreground"><FileTextIcon className="size-4" /><span className="truncate">{fileName || "jaaropgaaf-2025.pdf"}</span></div>
                <div className="space-y-2" aria-hidden="true">
                  {[70, 95, 55, 85, 40, 90, 60].map((w, i) => (
                    <div key={i} className={cn("h-2 rounded bg-muted", w === 70 ? "w-9/12" : w === 95 ? "w-11/12" : w === 55 ? "w-6/12" : w === 85 ? "w-10/12" : w === 40 ? "w-5/12" : w === 90 ? "w-11/12" : "w-7/12")} />
                  ))}
                </div>
                {phase === 1 && <div aria-hidden="true" className="animate-demo-scan pointer-events-none absolute inset-x-0 h-12 bg-gradient-to-b from-transparent via-brand-orange/25 to-transparent" />}
              </div>

              <div className="mt-4 rounded-xl border bg-background">
                <div className="flex items-center justify-between border-b px-4 py-2.5">
                  <p className="flex items-center gap-2 text-xs font-extrabold uppercase tracking-wide text-navy"><SparklesIcon className="size-4 text-brand-orange" />Podatnik</p>
                  <span className="rounded-full bg-muted px-2.5 py-1 text-[11px] font-bold text-muted-foreground">{d.sampleData}</span>
                </div>
                <dl className="divide-y text-sm">
                  {extracted.map(([k, v], i) => (
                    <div key={k} className={cn("flex items-center justify-between gap-3 px-4 py-2.5 transition-opacity duration-300", i < read ? "opacity-100" : "opacity-0")}>
                      <dt className="text-muted-foreground">{k}</dt>
                      <dd className="flex items-center gap-2 text-right font-semibold">{v}<CheckCircle2Icon className="size-4 shrink-0 text-success" aria-hidden="true" /></dd>
                    </div>
                  ))}
                </dl>
              </div>

              {phase >= 4 && (
                <div className="mt-4 rounded-xl border border-brand-orange/40 bg-brand-orange/5 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground">{d.fields.refund}</p>
                  <p className="text-3xl font-extrabold tracking-tight text-navy">{DATA.refund}</p>
                  <p className="text-xs text-muted-foreground">{d.refundNote}</p>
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
            <div className="grid grid-cols-[120px_1fr] sm:grid-cols-[150px_1fr]">
              <nav aria-label="Voorbeeldmenu" className="space-y-1 border-r bg-exact-slate/70 p-3 text-xs font-semibold">
                {["Cliënten", "Aangiften", "Werkprogramma", "Rapportages"].map((n, i) => (
                  <div key={n} className={cn("rounded px-2.5 py-2", i === 0 ? "bg-background font-extrabold text-exact shadow-sm" : "text-foreground/70")}>{n}</div>
                ))}
              </nav>
              <div className="min-w-0 p-4">
                <p className="truncate text-xs text-muted-foreground">Cliënten › {apiDone ? "Kowalski, M." : "Nieuwe cliënt"} › IB 2025</p>
                <div className="mt-3 flex gap-1 border-b text-xs font-bold" role="tablist">
                  {([["client", "Cliënt"], ["children", "Kinderen"], ["income", "Loon en loonheffing"]] as [Tab, string][]).map(([k, l]) => (
                    <div key={k} role="tab" aria-selected={tab === k} className={cn("-mb-px border-b-2 px-3 py-2 whitespace-nowrap", tab === k ? "border-exact text-exact" : "border-transparent text-muted-foreground")}>{l}</div>
                  ))}
                </div>

                <div className="mt-4 grid gap-3 sm:grid-cols-2">
                  {tab === "client" && CLIENT_FIELDS.map(([l, v]) => (
                    <Field key={l} label={l} value={apiDone ? v : ""} state={apiDone ? "api" : "empty"} />
                  ))}
                  {tab === "children" && ["childName", "childBirth"].map((id) => {
                    const f = filled(id);
                    return <Field key={id} label={f.label} value={f.text} state={f.active ? "typing" : f.done ? "filled" : "empty"} checked={phase === 5} />;
                  })}
                  {tab === "income" && ["employer", "period", "wage", "tax"].map((id) => {
                    const f = filled(id);
                    return <Field key={id} label={f.label} value={f.text} state={f.active ? "typing" : f.done ? "filled" : "empty"} checked={phase === 5} />;
                  })}
                </div>

                <div className="mt-5 flex items-center justify-between gap-3 border-t pt-4">
                  <p className="text-[11px] text-muted-foreground">{phase === 5 ? <span className="inline-flex items-center gap-1.5 font-bold text-success"><ShieldCheckIcon className="size-4" />{d.checked}</span> : d.filledBy}</p>
                  <div className="flex gap-2">
                    <span className="rounded border px-3 py-1.5 text-xs font-bold text-muted-foreground">Annuleren</span>
                    <span className={cn("rounded px-3 py-1.5 text-xs font-bold text-white", phase >= 4 ? "bg-exact" : "bg-exact/40")}>Opslaan</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          {phase === 4 && (
            <div className="mt-4 flex justify-end">
              <Button type="button" onClick={() => setPhase(5)} className="h-11 gap-2 rounded-lg px-6 font-bold"><ShieldCheckIcon className="size-4" />{d.check}</Button>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Field({ label, value, state, checked }: { label: string; value: string; state: "empty" | "typing" | "filled" | "api"; checked?: boolean }) {
  const { t } = useLocale();
  const d = t.office.demo;
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <p className="truncate text-[11px] font-bold text-muted-foreground">{label}</p>
        {state === "api" && <span className="shrink-0 rounded bg-navy/10 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-navy uppercase">{d.tagApi}</span>}
        {state === "filled" && <span className="shrink-0 rounded bg-brand-orange/15 px-1.5 py-0.5 text-[9px] font-extrabold tracking-wide text-brand-orange uppercase">{d.tagPodatnik}</span>}
      </div>
      <div
        className={cn(
          "flex h-9 items-center justify-between gap-2 rounded border px-2.5 text-sm transition-colors",
          state === "empty" && "bg-muted/40",
          state === "typing" && "border-brand-orange bg-brand-orange/5 ring-2 ring-brand-orange/30",
          state === "filled" && "border-brand-orange/50 bg-brand-orange/5",
          state === "api" && "border-navy/30 bg-navy/5",
          checked && "border-success/60 bg-success/5",
        )}
      >
        <span className="truncate font-semibold">{value}{state === "typing" && <span className="ml-px inline-block h-4 w-0.5 translate-y-0.5 animate-pulse bg-brand-orange" />}</span>
        {checked && <CheckCircle2Icon className="size-4 shrink-0 text-success" aria-hidden="true" />}
      </div>
    </div>
  );
}
