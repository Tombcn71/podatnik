"use client";

import { CheckCircle2Icon } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { approveBrief, finishRegeling, saveBrief } from "@/app/actions/regeling-kantoor";
import { useLocale } from "@/components/providers/locale-provider";
import { Button } from "@/components/ui/button";

const TEXT = {
  pl: { draft: "Wersja robocza", approved: "Zatwierdzone", sent: "Załatwione", approve: "Zatwierdź", print: "Drukuj / PDF", finish: "Oznacz jako załatwione", saved: "Zapisano", by: "przez" },
  nl: { draft: "Concept", approved: "Goedgekeurd", sent: "Afgehandeld", approve: "Goedkeuren", print: "Afdrukken / PDF", finish: "Afhandelen", saved: "Opgeslagen", by: "door" },
};

export function BriefEditor({ id, content, status, approvedBy }: { id: string; content: string; status: string; approvedBy: string | null }) {
  const { locale } = useLocale();
  const x = TEXT[locale];
  const router = useRouter();
  const [text, setText] = useState(content);
  const [msg, setMsg] = useState("");
  const [pending, start] = useTransition();
  const locked = status === "klaar" || status === "ingediend";

  const run = (fn: () => Promise<{ ok: boolean }>) => start(async () => { const r = await fn(); if (r.ok) router.refresh(); });
  const print = () => {
    const w = window.open("", "_blank");
    if (!w) return;
    w.document.write(`<pre style="font:14px/1.6 Georgia,serif;white-space:pre-wrap;margin:40px">${text.replace(/&/g, "&amp;").replace(/</g, "&lt;")}</pre>`);
    w.document.close();
    w.print();
  };

  return (
    <div>
      <p className={locked ? "mb-2 flex items-center gap-1.5 text-sm font-bold text-success" : "mb-2 text-sm font-bold text-muted-foreground"}>
        {locked && <CheckCircle2Icon className="size-4" />}
        {status === "ingediend" ? x.sent : locked ? `${x.approved} ${approvedBy ? `${x.by} ${approvedBy}` : ""}` : x.draft}
      </p>
      <textarea
        value={text}
        readOnly={locked}
        rows={24}
        onChange={(e) => { setText(e.target.value); setMsg(""); }}
        onBlur={() => { if (!locked && text !== content) run(() => saveBrief(id, text).then((r) => { if (r.ok) setMsg(x.saved); return r; })); }}
        className="w-full rounded-xl border bg-background p-4 font-mono text-sm read-only:bg-muted/40"
        aria-label="Brief"
      />
      {msg && <p role="status" className="text-xs text-muted-foreground">{msg}</p>}
      <div className="mt-3 flex flex-wrap gap-3">
        {!locked ? (
          <Button type="button" disabled={pending} onClick={() => run(async () => { await saveBrief(id, text); return approveBrief(id); })} className="h-11 rounded-lg px-6 font-bold">{x.approve}</Button>
        ) : (
          <>
            <Button type="button" onClick={print} className="h-11 rounded-lg px-6 font-bold">{x.print}</Button>
            {status === "klaar" && <Button type="button" variant="outline" disabled={pending} onClick={() => run(() => finishRegeling(id))} className="h-11 rounded-lg px-6 font-bold">{x.finish}</Button>}
          </>
        )}
      </div>
    </div>
  );
}
