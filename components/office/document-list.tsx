"use client";

import { FileTextIcon } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { cn } from "@/lib/utils";

export type DocRow = { id: string; href: string; soort: "aangifte" | "regeling" | "zaak"; title: string; sub: string; date: string; status: string; statusLabel: string };

const TEXT = {
  pl: { all: "Wszystkie", aangifte: "Zeznania", regeling: "Raty", zaak: "Inne sprawy", search: "Szukaj dokumentu", empty: "Brak dokumentów." },
  nl: { all: "Alle", aangifte: "Aangiftes", regeling: "Betalingsregelingen", zaak: "Overige zaken", search: "Zoek document", empty: "Nog geen documenten." },
};

export function DocumentList({ rows }: { rows: DocRow[] }) {
  const { locale } = useLocale();
  const x = TEXT[locale];
  const [filter, setFilter] = useState<"" | DocRow["soort"]>("");
  const [q, setQ] = useState("");
  const shown = rows.filter((r) => (!filter || r.soort === filter) && `${r.title} ${r.sub}`.toLowerCase().includes(q.toLowerCase()));
  const done = (s: string) => s === "klaar" || s === "ingediend" || s === "uitbetaald";

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex gap-2" role="group">
          {(["", "aangifte", "regeling", "zaak"] as const).map((k) => (
            <button key={k || "alle"} type="button" onClick={() => setFilter(k)} aria-pressed={filter === k} className={cn("rounded-full border px-3.5 py-1.5 text-xs font-bold", filter === k ? "border-navy bg-navy text-white" : "hover:border-navy")}>
              {k === "" ? x.all : x[k]}
            </button>
          ))}
        </div>
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder={x.search} aria-label={x.search} className="h-10 w-full max-w-xs rounded-lg border bg-background px-3 text-sm" />
      </div>
      {shown.length === 0 ? (
        <p className="rounded-xl border p-6 text-muted-foreground">{x.empty}</p>
      ) : (
        <ul className="divide-y rounded-xl border">
          {shown.map((r) => (
            <li key={r.id}>
              <Link href={r.href} className="flex items-center justify-between gap-4 px-5 py-4 hover:bg-muted/40">
                <span className="flex min-w-0 items-center gap-3">
                  <FileTextIcon className={cn("size-5 shrink-0", r.soort === "regeling" ? "text-brand-orange" : "text-navy")} />
                  <span className="min-w-0">
                    <strong className="block truncate">{r.title}</strong>
                    <small className="block truncate text-muted-foreground">{r.sub}</small>
                  </span>
                </span>
                <span className={cn("shrink-0 rounded-full px-3 py-1 text-xs font-bold", done(r.status) ? "bg-success/15 text-success" : "bg-muted text-muted-foreground")}>{r.statusLabel}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
