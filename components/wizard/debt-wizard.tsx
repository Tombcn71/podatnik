"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { saveDebtRequest } from "@/app/actions/dossiers";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { useDemo } from "@/components/providers/demo-provider";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Slider } from "@/components/ui/slider";
import { Field, SummaryRow, WizardShell } from "@/components/wizard/wizard-shell";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft-storage";
import { euro } from "@/lib/format";
import { useSignedIn } from "@/lib/use-signed-in";
import { format } from "@/lib/i18n/dictionaries";

export function DebtWizard() {
  const { t, locale } = useLocale();
  const x = t.debt;
  const href = useHref();
  const router = useRouter();
  const demo = useDemo();
  const [step, setStep] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const signedIn = useSignedIn();
  const [restored, setRestored] = useState(false);
  useEffect(() => {
    const d = loadDraft("debt");
    if (d) {
      demo.setDebt(d.values);
      setStep(d.step);
    }
    setRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const v = { kind: x.kindOptions[0], amount: "3600", reference: "DEMO-2026", months: "12", ...demo.debt };
  const months = Math.max(1, Number(v.months) || 12);
  const amount = Number(v.amount);
  const set = (k: string, value: string) => {
    demo.setDebt({ ...v, [k]: value });
    demo.setDraft("debt", true);
  };

  const [saveError, setSaveError] = useState(false);
  const submit = async () => {
    if (step < x.steps.length - 1) {
      if (restored) saveDraft("debt", { values: v, step: step + 1 });
      return setStep(step + 1);
    }
    if (!confirmed) return;
    // Opslaan vraagt een account: eerst inloggen, dan terug naar de samenvatting.
    if (signedIn === false) {
      saveDraft("debt", { values: v, step });
      return router.push(`${href("/sign-up")}?redirect_url=${encodeURIComponent(href("/debt"))}`);
    }
    setSaveError(false);
    if (CLERK_ENABLED) {
      const r = await saveDebtRequest(v);
      if (!r.ok) {
        if (r.error === "auth") return router.push(`${href("/sign-in")}?redirect_url=${encodeURIComponent(href("/debt"))}`);
        return setSaveError(true);
      }
    } else {
      demo.addCase({ type: "debt", title: x.caseTitle, note: format(x.caseNote, { amount: euro(locale, amount), months }) });
    }
    clearDraft("debt");
    demo.setDraft("debt", false);
    demo.setDebt({});
    demo.setSession(true);
    router.push(href("/account?tab=cases"));
    router.refresh();
  };

  return (
    <WizardShell title={x.title} steps={x.steps} step={step} saveLabel={x.save} error={saveError ? t.common.saveError : undefined} onSubmit={submit} onBack={() => (step ? setStep(step - 1) : router.push(href("/")))}>
      {step === 0 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s0Title}</h2>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label={x.kind} htmlFor="kind">
              <NativeSelect id="kind" value={v.kind} onChange={(e) => set("kind", e.target.value)}>
                {x.kindOptions.map((o) => <option key={o}>{o}</option>)}
              </NativeSelect>
            </Field>
            <Field label={x.amount} htmlFor="amount">
              <Input id="amount" type="number" min={1} required inputMode="numeric" className="h-11" value={v.amount} onChange={(e) => set("amount", e.target.value)} />
            </Field>
          </div>
          <Field label={x.reference} htmlFor="reference">
            <Input id="reference" required className="h-11" value={v.reference} onChange={(e) => set("reference", e.target.value)} />
          </Field>
        </>
      )}
      {step === 1 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s1Title}</h2>
          <Field label={`${x.months}: ${months}`} htmlFor="months">
            <Slider id="months" aria-label={x.months} min={1} max={12} step={1} value={months} onValueChange={(n) => set("months", String(Array.isArray(n) ? n[0] : n))} className="py-3" />
          </Field>
          <div className="mt-5 rounded-xl border p-5">
            <p className="text-muted-foreground">{x.monthly}</p>
            <div className="text-4xl font-extrabold tracking-tight text-navy">{euro(locale, amount / months)}</div>
            <p className="mt-1 text-muted-foreground">{x.monthlyNote}</p>
          </div>
        </>
      )}
      {step === 2 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s2Title}</h2>
          <div className="mt-3">
            <SummaryRow label={x.sumAmount} value={euro(locale, amount)} />
            <SummaryRow label={x.sumMonths} value={String(months)} />
            <SummaryRow label={x.sumMonthly} value={euro(locale, amount / months)} />
          </div>
          <label className="mt-4 flex items-center gap-3 text-sm font-semibold">
            <Checkbox checked={confirmed} onCheckedChange={(c) => setConfirmed(!!c)} required />
            {x.confirm}
          </label>
          <div className="my-5 border-l-[3px] border-brand-orange bg-muted px-4 py-3.5 text-xs text-muted-foreground">{x.notice}</div>
        </>
      )}
    </WizardShell>
  );
}
