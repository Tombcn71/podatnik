import type { ReactNode } from "react";
import type { CategoryId } from "@/lib/categories";
import { cn } from "@/lib/utils";

/** Eigen lijniconen uit het brandbook: 24 × 24, lijndikte 1,7, afgeronde uiteinden. */
const PADEN: Record<string, ReactNode> = {
  podatki: (<><rect x="5" y="3" width="14" height="18" rx="2" /><path d="M8 7h8M8 11h2m4 0h2m-8 4h2m4 0h2m-8 3h2m4 0h2" /></>),
  dodatki: (<><rect x="3" y="6" width="18" height="14" rx="2" /><path d="M3 9V6l13-3v3m5 5h-5a3 3 0 0 0 0 6h5" /><path d="M16 14h.01" /></>),
  uwv: (<><rect x="3" y="7" width="18" height="14" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 12c5 4 13 4 18 0M10 14h4" /></>),
  svb: (<><circle cx="9" cy="7" r="3" /><path d="M3 20v-3a6 6 0 0 1 12 0v3M17 4a3 3 0 0 1 0 6m1 3a5 5 0 0 1 3 5v2" /></>),
  gemeente: <path d="m3 8 9-5 9 5H3zm2 3v7m5-7v7m4-7v7m5-7v7M3 21h18" />,
  raty: (<><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M7 3v4m10-4v4M3 10h18" /><circle cx="14" cy="15" r="3" /><path d="M14 13v2l2 1" /></>),
  scan: <path d="M8 3H4a1 1 0 0 0-1 1v4m13-5h4a1 1 0 0 1 1 1v4M3 16v4a1 1 0 0 0 1 1h4m13-5v4a1 1 0 0 1-1 1h-4M7 9h10M7 12h10M7 15h6" />,
  konto: (<><circle cx="12" cy="8" r="4" /><path d="M4 21v-2a8 8 0 0 1 16 0v2" /></>),
  dokument: <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8zM14 2v6h6M8 12h8m-8 4h6" />,
  status: (<><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>),
  pomoc: (<><path d="M21 11a9 9 0 0 1-9 9H4l2-4a9 9 0 1 1 15-5z" /><path d="M10 8a2 2 0 1 1 3 2c-1 .6-1 1-1 2m0 3h.01" /></>),
  poradniki: <path d="M12 5C9 3 5 3 3 4v15c3-1 6-1 9 1 3-2 6-2 9-1V4c-2-1-6-1-9 1zm0 0v15" />,
};

export type IconName = CategoryId | "scan" | "konto" | "dokument" | "status" | "pomoc" | "poradniki";

export function BrandIcon({ name, className }: { name: IconName; className?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" className={cn("size-7", className)}>
      {PADEN[name]}
    </svg>
  );
}
