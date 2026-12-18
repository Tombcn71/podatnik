"use client";

import type { FormEvent, ReactNode } from "react";
import { useLocale } from "@/components/providers/locale-provider";
import { Accent, Crumb, DemoNotice, Eyebrow } from "@/components/shared";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Page } from "@/components/shared";
import { format } from "@/lib/i18n/dictionaries";
import { cn } from "@/lib/utils";

export function WizardShell({ title, steps, step, saveLabel, error, onBack, onSubmit, children }: {
  title: string;
  steps: string[];
  step: number;
  saveLabel: string;
  error?: string;
  onBack: () => void;
  onSubmit: () => void | Promise<unknown>;
  children: ReactNode;
}) {
  const { t } = useLocale();
  const last = step === steps.length - 1;
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit();
  };
  return (
    <Page narrow>
      <Crumb label={title} />
      <Eyebrow>Podatnik.nl</Eyebrow>
      <h1 className="mt-3 text-4xl font-extrabold">{title}<Accent /></h1>
      <p className="mt-1 text-xs font-semibold text-muted-foreground">{format(t.common.stepOf, { n: step + 1, total: steps.length })} · {steps[step]}</p>
      <div className="my-5 flex gap-1.5" role="progressbar" aria-valuemin={1} aria-valuemax={steps.length} aria-valuenow={step + 1}>
        {steps.map((s, i) => (
          <span key={s} className={cn("h-1.5 flex-1 rounded", i <= step ? "bg-navy" : "bg-muted")} />
        ))}
      </div>
      <form onSubmit={submit} className="rounded-xl border bg-card p-5 md:p-6">
        {children}
        {error && <p role="alert" className="mt-4 rounded-lg bg-destructive/10 px-3 py-2 text-sm font-semibold text-destructive">{error}</p>}
        <div className="mt-6 flex justify-between gap-3">
          <Button type="button" variant="outline" onClick={onBack} className="h-11 rounded-lg px-5 font-bold">
            {step ? t.common.back : t.common.cancel}
          </Button>
          <Button type="submit" className="h-11 rounded-lg px-5 font-bold">
            {last ? saveLabel : `${t.common.next} →`}
          </Button>
        </div>
      </form>
      <DemoNotice />
    </Page>
  );
}

export function Field({ label, htmlFor, children }: { label: string; htmlFor: string; children: ReactNode }) {
  return (
    <div className="mt-4">
      <Label htmlFor={htmlFor} className="mb-1.5 text-[13px] font-semibold">{label}</Label>
      {children}
    </div>
  );
}

export function SummaryRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center justify-between gap-3 border-b py-4 last:border-0">
      <b>{label}</b>
      <span>{value}</span>
    </div>
  );
}
