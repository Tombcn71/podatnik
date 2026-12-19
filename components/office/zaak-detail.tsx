"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { approveZaak, finishZaak, saveZaakKantoor } from "@/app/actions/zaak-kantoor";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type F = { key: string; label: string };
const TEXT = {
  nl: { draft: "Te controleren", approved: "Goedgekeurd", sent: "Afgehandeld", by: "door", approve: "Goedkeuren", print: "Afdrukken / PDF", finish: "Afhandelen", fields: "Gegevens", letter: "Brief", warn: "Controleer", ok: "Kenmerk en bedragen kloppen met de brief." },
  pl: { draft: "Do sprawdzenia", approved: "Zatwierdzone", sent: "Załatwione", by: "przez", approve: "Zatwierdź", print: "Drukuj / PDF", finish: "Oznacz jako załatwione", fields: "Dane", letter: "Pismo", warn: "Sprawdź", ok: "Numer sprawy i kwoty zgadzają się z pismem." },
};

export function ZaakDetail({ id, soortId, fields, values, onzeker, brief, warnings, status, approvedBy, locale }: {
  id: string; soortId: string; fields: F[]; values: Record<string, string>; onzeker: string[]; brief: string | null; warnings: string[]; status: string; approvedBy: string | null; locale: "pl" | "nl";
}) {
  const x = TEXT[locale];
  const router = useRouter();
  const [v, setV] = useState(values);
  const [b, setB] = useState(brief);
  const [unsure, setUnsure] = useState(onzeker);
  const [pending, start] = useTransition();
  const locked = status === "klaar" || status === "ingediend";
  const run = (fn: () => Promise<{ ok: boolean }>) => start(async () => { const r = await fn(); if (r.ok) router.refresh(); });
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;");
    const body = b ?? fields.map((f) => `${f.label}: ${v[f.key] || "-"}`).join("\n");
    w.document.write(`<pre style="font:14px/1.6 Georgia,serif;white-space:pre-wrap;margin:40px">${esc(body)}</pre>`);
    w.document.close();
    w.print();
  };

  return (
    <div>
      <p className={cn("mb-3 flex items-center gap-1.5 text-sm font-bold", locked ? "text-success" : "text-muted-foreground")}>
        {locked && <CheckCircle2Icon className="size-4" />}
        {status === "ingediend" ? x.sent : locked ? `${x.approved}${approvedBy ? ` ${x.by} ${approvedBy}` : ""}` : x.draft}
      </p>

      <h2 className="mt-4 mb-3 text-lg font-bold">{x.fields}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((f) => (
          <label key={f.key} className="block text-sm">
            <span className="text-xs font-semibold text-muted-foreground">{f.label}</span>
            <input
              value={v[f.key] ?? ""}
              readOnly={locked}
              onChange={(e) => { setV({ ...v, [f.key]: e.target.value }); setUnsure(unsure.filter((k) => k !== f.key)); }}
              className={cn("mt-1 h-10 w-full rounded-md border bg-background px-3 text-sm", v[f.key] && !unsure.includes(f.key) && "border-success/50 bg-success/5", unsure.includes(f.key) && "border-amber-500 bg-amber-50", locked && "bg-muted/40")}
            />
          </label>
        ))}
      </div>

      {brief !== null && (
        <>
          <h2 className="mt-8 mb-3 text-lg font-bold">{x.letter}</h2>
          {warnings.length ? (
            <ul className="mb-3 list-disc rounded-lg bg-muted p-4 pl-8 text-sm"><li className="-ml-1 list-none font-bold">{x.warn}</li>{warnings.map((w) => <li key={w}>{w}</li>)}</ul>
          ) : (
            <p className="mb-3 text-sm font-semibold text-success">{x.ok}</p>
          )}
          <textarea value={b ?? ""} readOnly={locked} rows={22} onChange={(e) => setB(e.target.value)} className="w-full rounded-xl border bg-background p-4 font-mono text-sm read-only:bg-muted/40" aria-label={x.letter} />
        </>
      )}

      <div className="mt-4 flex flex-wrap gap-3">
        {!locked ? (
          <Button type="button" disabled={pending} onClick={() => run(() => approveZaak(id, soortId, v, b))} className="h-11 rounded-lg px-6 font-bold">{x.approve}</Button>
        ) : (
          <>
            <Button type="button" onClick={print} className="h-11 rounded-lg px-6 font-bold">{x.print}</Button>
            {status === "klaar" && <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => finishZaak(id))} className="h-11 rounded-lg px-6 font-bold">{x.finish}</Button>}
          </>
        )}
        {!locked && <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => saveZaakKantoor(id, soortId, v, b))} className="h-11 rounded-lg px-6 font-bold">{locale === "pl" ? "Zapisz" : "Opslaan"}</Button>}
      </div>
    </div>
  );
}
