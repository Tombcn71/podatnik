"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent, type ReactNode } from "react";
import { createExtensionKey, revokeExtensionKey, saveExact, saveTaskovsky, type loadIntegrations } from "@/app/actions/integrations";
import { useLocale } from "@/components/providers/locale-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { dateTimeFmt } from "@/lib/office-util";

type Integrations = Awaited<ReturnType<typeof loadIntegrations>>;
type Key = { id: string; name: string; createdAt: string; lastUsedAt: string | null; revoked: boolean };

function Card({ title, desc, on, children }: { title: string; desc: string; on: boolean; children: ReactNode }) {
  const { t } = useLocale();
  return (
    <section className="rounded-xl border p-5 md:p-6">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="text-lg font-bold">{title}</h2>
        <Badge variant={on ? "default" : "secondary"}>{on ? t.office.conn.on : t.office.conn.off}</Badge>
      </div>
      <p className="mt-1 mb-5 text-sm text-muted-foreground">{desc}</p>
      {children}
    </section>
  );
}

function Field({ id, label, children }: { id: string; label: string; children: ReactNode }) {
  return (
    <div className="mt-4 first:mt-0">
      <Label htmlFor={id} className="mb-1.5 text-[13px] font-semibold">{label}</Label>
      {children}
    </div>
  );
}

export function ConnectionsView({ integrations, keys }: { integrations: Integrations; keys: Key[] }) {
  const { t, locale } = useLocale();
  const c = t.office.conn;
  const router = useRouter();
  const [pending, start] = useTransition();
  const [msg, setMsg] = useState<Record<string, "ok" | "err" | undefined>>({});
  const [newKey, setNewKey] = useState<string | null>(null);

  const submit = (name: string, run: (data: Record<string, string>) => Promise<{ ok: boolean }>) => (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const data = Object.fromEntries(new FormData(e.currentTarget).entries()) as Record<string, string>;
    start(async () => {
      const r = await run(data);
      setMsg((m) => ({ ...m, [name]: r.ok ? "ok" : "err" }));
      if (r.ok) router.refresh();
    });
  };
  const status = (name: string) => msg[name] && <p role="status" className={msg[name] === "ok" ? "mt-3 text-sm font-semibold text-success" : "mt-3 text-sm font-semibold text-destructive"}>{msg[name] === "ok" ? c.saved : c.saveError}</p>;

  return (
    <div className="px-5 py-8 md:px-8">
      <div className="mb-8">
        <h1 className="text-3xl font-extrabold md:text-4xl">{c.title}<span className="text-brand-orange">.</span></h1>
        <p className="mt-2 text-muted-foreground">{c.intro}</p>
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <Card title={c.exact.title} desc={c.exact.desc} on={integrations.exact.configured}>
          <form onSubmit={submit("exact", saveExact)}>
            <Field id="apiUrl" label={c.exact.apiUrl}><Input id="apiUrl" name="apiUrl" type="url" required defaultValue={integrations.exact.apiUrl} className="h-11" /></Field>
            <Field id="apiId" label={c.exact.apiId}><Input id="apiId" name="apiId" required defaultValue={integrations.exact.apiId} className="h-11" autoComplete="off" /></Field>
            <Field id="apiKey" label={c.exact.apiKey}>
              <Input id="apiKey" name="apiKey" type="password" required={!integrations.exact.hasKey} placeholder={integrations.exact.hasKey ? c.exact.keyKept : ""} className="h-11" autoComplete="off" />
            </Field>
            <Button type="submit" disabled={pending} className="mt-5 h-11 rounded-lg px-5 font-bold">{c.save}</Button>
            {status("exact")}
            {integrations.exact.configured && <p className="mt-3 text-xs text-muted-foreground">{c.exact.note}</p>}
          </form>
        </Card>

        <Card title={c.taskovsky.title} desc={c.taskovsky.desc} on={integrations.taskovsky.configured}>
          <form onSubmit={submit("taskovsky", saveTaskovsky)}>
            <Field id="addresses" label={c.taskovsky.addresses}>
              <Textarea id="addresses" name="addresses" rows={4} required defaultValue={integrations.taskovsky.addresses} placeholder="naam@tickets.taskovsky.com" />
            </Field>
            <p className="mt-1.5 text-xs text-muted-foreground">{c.taskovsky.hint}</p>
            <Button type="submit" disabled={pending} className="mt-5 h-11 rounded-lg px-5 font-bold">{c.save}</Button>
            {status("taskovsky")}
            {integrations.taskovsky.configured && <p className="mt-3 text-xs text-muted-foreground">{c.taskovsky.note}</p>}
          </form>
        </Card>
      </div>

      <div className="mt-6">
        <Card title={c.ext.title} desc={c.ext.desc} on={keys.some((k) => !k.revoked)}>
          <form
            className="flex flex-col gap-3 sm:flex-row sm:items-end"
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.currentTarget;
              const name = String(new FormData(form).get("name") ?? "");
              start(async () => {
                const r = await createExtensionKey(name);
                if (r.ok) { setNewKey(r.key); form.reset(); router.refresh(); }
              });
            }}
          >
            <div className="flex-1">
              <Label htmlFor="name" className="mb-1.5 text-[13px] font-semibold">{c.ext.nameLabel}</Label>
              <Input id="name" name="name" required maxLength={80} className="h-11" />
            </div>
            <Button type="submit" disabled={pending} className="h-11 rounded-lg px-5 font-bold">{c.ext.create}</Button>
          </form>
          {newKey && (
            <div role="status" className="mt-4 rounded-lg border border-brand-orange bg-brand-orange/5 p-4">
              <p className="text-sm font-semibold">{c.ext.copyNote}</p>
              <code className="mt-2 block break-all rounded bg-background p-2 text-sm">{newKey}</code>
            </div>
          )}
          <ul className="mt-5 divide-y rounded-lg border text-sm">
            {keys.length === 0 && <li className="px-4 py-6 text-center text-muted-foreground">{c.ext.empty}</li>}
            {keys.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3">
                <div>
                  <p className="font-bold">{k.name}</p>
                  <p className="text-xs text-muted-foreground">{c.ext.lastUsed}: {k.lastUsedAt ? dateTimeFmt(locale, new Date(k.lastUsedAt)) : c.ext.never}</p>
                </div>
                {k.revoked ? (
                  <Badge variant="secondary">{c.ext.revoked}</Badge>
                ) : (
                  <Button type="button" variant="outline" size="sm" disabled={pending} className="h-9 px-3 font-bold" onClick={() => start(async () => { await revokeExtensionKey(k.id); router.refresh(); })}>{c.ext.revoke}</Button>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </div>
  );
}
