import type { ComponentProps } from "react";
import { cn } from "@/lib/utils";

/** Native select in de stijl van Input (stabiel op mobiel). */
export function NativeSelect({ className, ...props }: ComponentProps<"select">) {
  return (
    <select
      className={cn("h-11 w-full rounded-lg border border-input bg-background px-3 text-base text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/30 md:text-sm", className)}
      {...props}
    />
  );
}
