import type { ReactNode } from "react";
import { AppShell } from "@/components/layout/app-shell";

/** Altijd vers uit de database (zonder login weet Next anders niet dat de pagina per bezoek verschilt). */
export const dynamic = "force-dynamic";

/** Werkomgeving (kantoor en klant): zijbalk in plaats van de openbare header. */
export default function AppLayout({ children }: { children: ReactNode }) {
  return <AppShell>{children}</AppShell>;
}
