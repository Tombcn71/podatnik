import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Head({ title, intro }: { title: string; intro?: string }) {
  return (
    <div className="mb-8">
      <h1 className="text-3xl font-extrabold md:text-4xl">{title}<span className="text-brand-orange">.</span></h1>
      {intro && <p className="mt-2 text-muted-foreground">{intro}</p>}
    </div>
  );
}

export function TableWrap({ head, children, empty, isEmpty }: { head: string[]; children: ReactNode; empty: string; isEmpty: boolean }) {
  return (
    <div className="overflow-x-auto rounded-xl border">
      <table className="w-full min-w-[560px] text-left text-sm">
        <thead className="bg-muted text-xs font-bold uppercase tracking-wide text-muted-foreground">
          <tr>{head.map((h) => <th key={h} className="px-4 py-3">{h}</th>)}</tr>
        </thead>
        <tbody>
          {children}
          {isEmpty && <tr><td colSpan={head.length} className="px-4 py-10 text-center text-muted-foreground">{empty}</td></tr>}
        </tbody>
      </table>
    </div>
  );
}

export const Row = ({ children, className }: { children: ReactNode; className?: string }) => <tr className={cn("border-t hover:bg-muted/40", className)}>{children}</tr>;
export const Cell = ({ children, className }: { children: ReactNode; className?: string }) => <td className={cn("px-4 py-3", className)}>{children}</td>;
