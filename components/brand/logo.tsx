import { LOGO_PADEN } from "@/lib/logo-paden";
import { cn } from "@/lib/utils";

export function Logo({ className, label = "Podatnik.nl" }: { className?: string; label?: string }) {
  return (
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 520 108" role="img" aria-label={label} className={cn("block h-auto w-full", className)}>
      {LOGO_PADEN.map((p, i) => (
        <path key={i} transform={p.transform} d={p.d} className={p.kleur === "orange" ? "fill-brand-orange" : "fill-navy"} />
      ))}
    </svg>
  );
}
