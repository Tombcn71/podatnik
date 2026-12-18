import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

/** Werkomgeving (kantoor en klant): zijbalk in plaats van de openbare header. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
