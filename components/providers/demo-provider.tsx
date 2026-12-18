"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export type DemoCase = { title: string; note: string; type: "tax" | "debt" };
export type TaxDraft = Record<string, string>;
export type DebtDraft = Record<string, string>;

type Value = {
  session: boolean;
  setSession: (v: boolean) => void;
  cases: DemoCase[];
  addCase: (c: DemoCase) => void;
  files: string[];
  addFiles: (names: string[]) => void;
  tax: TaxDraft;
  debt: DebtDraft;
  setTax: (d: TaxDraft) => void;
  setDebt: (d: DebtDraft) => void;
  drafts: { tax: boolean; debt: boolean };
  setDraft: (kind: "tax" | "debt", v: boolean) => void;
};

const DemoContext = createContext<Value | null>(null);

/** Alle demo-gegevens leven alleen in het geheugen van de sessie (niets naar een server). */
export function DemoProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState(false);
  const [cases, setCases] = useState<DemoCase[]>([]);
  const [files, setFiles] = useState<string[]>([]);
  const [tax, setTax] = useState<TaxDraft>({});
  const [debt, setDebt] = useState<DebtDraft>({});
  const [drafts, setDrafts] = useState({ tax: false, debt: false });

  const addCase = useCallback((c: DemoCase) => setCases((l) => [...l, c]), []);
  const addFiles = useCallback((n: string[]) => setFiles((l) => [...l, ...n]), []);
  const setDraft = useCallback((kind: "tax" | "debt", v: boolean) => setDrafts((d) => ({ ...d, [kind]: v })), []);

  const value = useMemo(
    () => ({ session, setSession, cases, addCase, files, addFiles, tax, debt, setTax, setDebt, drafts, setDraft }),
    [session, cases, addCase, files, addFiles, tax, debt, drafts, setDraft],
  );
  return <DemoContext.Provider value={value}>{children}</DemoContext.Provider>;
}

export function useDemo() {
  const value = useContext(DemoContext);
  if (!value) throw new Error("useDemo buiten DemoProvider");
  return value;
}
