"use client";

import { upload } from "@vercel/blob/client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { BrandIcon } from "@/components/brand/icons";
import { saveTaxDossier } from "@/app/actions/dossiers";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { useDemo } from "@/components/providers/demo-provider";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { Field, SummaryRow, WizardShell } from "@/components/wizard/wizard-shell";
import { clearDraft, loadDraft, saveDraft } from "@/lib/draft-storage";
import { euro } from "@/lib/format";
import { useSignedIn } from "@/lib/use-signed-in";
import { useUserId } from "@/lib/use-user-id";
import { safeName, UPLOAD_MAX_BYTES, UPLOAD_TYPES, type UploadedFile } from "@/lib/upload";
import { format } from "@/lib/i18n/dictionaries";

export function TaxWizard() {
  const { t, locale } = useLocale();
  const x = t.tax;
  const href = useHref();
  const router = useRouter();
  const demo = useDemo();
  const [step, setStep] = useState(0);
  const [confirmed, setConfirmed] = useState(false);
  const signedIn = useSignedIn();
  const userId = useUserId();
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState(false);
  const [restored, setRestored] = useState(false);
  // Na het inloggen verder waar de gebruiker was (concept staat alleen in de browser).
  useEffect(() => {
    const d = loadDraft("tax");
    if (d) {
      demo.setTax(d.values);
      setStep(d.step);
    }
    setRestored(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  // Zonder account geen toegang tot de gevoelige stappen (ook niet via een bewaard concept).
  useEffect(() => {
    if (signedIn === false && step > 0) setStep(0);
  }, [signedIn, step]);
  const v = {
    year: "2025", residence: x.residenceOptions[0], name: x.profileDefault, income: "42000", withheld: "8000",
    partner: x.yesNo[0], foreign: x.yesNo[0], home: x.yesNo[0], extra: x.extraOptions[0], files: "",
    ...demo.tax,
  };
  const files: UploadedFile[] = (() => {
    try {
      return JSON.parse(v.files || "[]");
    } catch {
      return [];
    }
  })();
  async function onFiles(list: FileList | null) {
    if (!list?.length || !userId) return;
    setUploadError(false);
    setUploading(true);
    let next = files;
    for (const f of Array.from(list)) {
      if (!UPLOAD_TYPES.includes(f.type) || f.size > UPLOAD_MAX_BYTES) { setUploadError(true); continue; }
      try {
        const r = await upload(`jaaropgaven/${userId}/${safeName(f.name)}`, f, { access: "private", handleUploadUrl: "/api/upload" });
        next = [...next, { pathname: r.pathname, name: f.name, size: f.size, type: f.type }];
      } catch {
        setUploadError(true);
      }
    }
    set("files", JSON.stringify(next));
    setUploading(false);
  }
  const set = (k: string, value: string) => {
    demo.setTax({ ...v, [k]: value });
    demo.setDraft("tax", true);
  };

  const [saveError, setSaveError] = useState(false);
  const submit = async () => {
    // Inkomen, BSN-nabije gegevens en uploaden vragen een account: eerst inloggen, dan terug naar deze stap.
    if (step === 0 && signedIn === false) {
      saveDraft("tax", { values: v, step: 1 });
      return router.push(`${href("/sign-up")}?redirect_url=${encodeURIComponent(href("/tax"))}`);
    }
    if (step < x.steps.length - 1) {
      if (restored) saveDraft("tax", { values: v, step: step + 1 });
      return setStep(step + 1);
    }
    if (!confirmed) return;
    setSaveError(false);
    if (CLERK_ENABLED) {
      const r = await saveTaxDossier(v);
      if (!r.ok) {
        if (r.error === "auth") return router.push(`${href("/sign-in")}?redirect_url=${encodeURIComponent(href("/tax"))}`);
        return setSaveError(true);
      }
    } else {
      demo.addCase({ type: "tax", title: format(x.caseTitle, { year: v.year }), note: format(x.caseNote, { income: euro(locale, Number(v.income)) }) });
    }
    clearDraft("tax");
    demo.setDraft("tax", false);
    demo.setTax({});
    demo.setSession(true);
    router.push(href("/account?tab=cases"));
    router.refresh();
  };

  return (
    <WizardShell title={x.title} steps={x.steps} step={step} saveLabel={x.save} error={saveError ? t.common.saveError : undefined} onSubmit={submit} onBack={() => (step ? setStep(step - 1) : router.push(href("/")))}>
      {step === 0 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s0Title}</h2>
          <p className="mt-2 text-muted-foreground">{x.s0Text}</p>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label={x.year} htmlFor="year">
              <NativeSelect id="year" value={v.year} onChange={(e) => set("year", e.target.value)}>
                {["2025", "2024", "2023"].map((y) => <option key={y}>{y}</option>)}
              </NativeSelect>
            </Field>
            <Field label={x.residence} htmlFor="residence">
              <NativeSelect id="residence" value={v.residence} onChange={(e) => set("residence", e.target.value)}>
                {x.residenceOptions.map((o) => <option key={o}>{o}</option>)}
              </NativeSelect>
            </Field>
          </div>
          <Field label={x.profileName} htmlFor="name">
            <Input id="name" required className="h-11" placeholder={x.profilePlaceholder} value={v.name} onChange={(e) => set("name", e.target.value)} />
          </Field>
        </>
      )}
      {step === 1 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s1Title}</h2>
          <p className="mt-2 text-muted-foreground">{x.s1Text}</p>
          <div className="grid gap-x-4 sm:grid-cols-2">
            <Field label={x.income} htmlFor="income">
              <Input id="income" type="number" min={0} required inputMode="numeric" className="h-11" value={v.income} onChange={(e) => set("income", e.target.value)} />
            </Field>
            <Field label={x.withheld} htmlFor="withheld">
              <Input id="withheld" type="number" min={0} required inputMode="numeric" className="h-11" value={v.withheld} onChange={(e) => set("withheld", e.target.value)} />
            </Field>
          </div>
          <div className="mt-5 rounded-[10px] border border-dashed border-input p-6 text-center">
            <BrandIcon name="scan" className="mx-auto mb-2 size-8" />
            <label htmlFor="upload" className="block font-bold">{x.upload}</label>
            <Input id="upload" type="file" multiple accept=".pdf,.jpg,.jpeg,.png,.heic" disabled={uploading || !userId} className="mt-3 h-auto py-2" onChange={(e) => { void onFiles(e.target.files); e.target.value = ""; }} />
            <small className="mt-2 block text-muted-foreground" role="status">{uploading ? x.uploading : x.uploadHint}</small>
            {uploadError && <small role="alert" className="mt-1 block font-semibold text-destructive">{x.uploadError}</small>}
          </div>
          {files.length > 0 && (
            <ul className="mt-4 divide-y rounded-lg border text-sm" aria-label={x.filesTitle}>
              {files.map((f) => (
                <li key={f.pathname} className="flex items-center justify-between gap-3 px-3 py-2.5">
                  <span className="min-w-0 break-all">{f.name}</span>
                  <button type="button" className="shrink-0 text-xs font-bold underline" onClick={() => set("files", JSON.stringify(files.filter((x2) => x2.pathname !== f.pathname)))}>{x.removeFile}</button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
      {step === 2 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s2Title}</h2>
          <div className="grid gap-x-4 sm:grid-cols-2">
            {([["partner", x.partner, x.yesNo], ["foreign", x.foreign, x.yesNo], ["home", x.home, x.yesNo], ["extra", x.extra, x.extraOptions]] as const).map(([k, label, opts]) => (
              <Field key={k} label={label} htmlFor={k}>
                <NativeSelect id={k} value={v[k]} onChange={(e) => set(k, e.target.value)}>
                  {opts.map((o) => <option key={o}>{o}</option>)}
                </NativeSelect>
              </Field>
            ))}
          </div>
        </>
      )}
      {step === 3 && (
        <>
          <h2 className="text-2xl font-extrabold">{x.s3Title}</h2>
          <p className="mt-2 text-muted-foreground">{x.s3Text}</p>
          <div className="mt-3">
            <SummaryRow label={x.sumYear} value={v.year} />
            <SummaryRow label={x.sumIncome} value={euro(locale, Number(v.income))} />
            <SummaryRow label={x.sumWithheld} value={euro(locale, Number(v.withheld))} />
            <SummaryRow label={x.sumSituation} value={v.residence} />
          </div>
          <div className="my-5 border-l-[3px] border-brand-orange bg-muted px-4 py-3.5 text-xs text-muted-foreground">{x.notice}</div>
          <label className="flex items-center gap-3 text-sm font-semibold">
            <Checkbox checked={confirmed} onCheckedChange={(c) => setConfirmed(!!c)} required />
            {x.confirm}
          </label>
        </>
      )}
    </WizardShell>
  );
}
