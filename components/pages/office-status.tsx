"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { setDossierStatus, STATUSSEN, type Status } from "@/app/actions/admin";
import { Button } from "@/components/ui/button";
import { STATUS_NL } from "@/lib/status";

export function OfficeStatus({ id, status }: { id: string; status: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [error, setError] = useState(false);
  return (
    <div>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Status">
        {STATUSSEN.map((s) => (
          <Button
            key={s}
            type="button"
            size="sm"
            variant={s === status ? "default" : "outline"}
            disabled={pending}
            onClick={() => start(async () => { setError(false); const r = await setDossierStatus(id, s as Status); if (!r.ok) setError(true); else router.refresh(); })}
            className="h-9 rounded-lg px-3 text-xs font-bold"
          >
            {STATUS_NL[s]}
          </Button>
        ))}
      </div>
      {error && <p role="alert" className="mt-2 text-sm font-semibold text-destructive">Wijzigen is niet gelukt.</p>}
    </div>
  );
}
