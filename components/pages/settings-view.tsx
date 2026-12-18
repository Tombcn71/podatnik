"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { useLocale } from "@/components/providers/locale-provider";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { Button } from "@/components/ui/button";
import { useOffice } from "@/lib/use-office";

export function SettingsView() {
  const { t } = useLocale();
  const s = t.office.set;
  const { user } = useUser();
  const { openUserProfile } = useClerk();
  const office = useOffice();
  const rows: [string, string][] = [
    [s.name, user?.fullName || "—"],
    [s.email, user?.primaryEmailAddress?.emailAddress ?? "—"],
    [s.role, office ? s.roleOffice : s.roleClient],
  ];
  return (
    <div className="max-w-2xl px-5 py-8 md:px-8">
      <h1 className="text-3xl font-extrabold md:text-4xl">{s.title}<span className="text-brand-orange">.</span></h1>
      <p className="mt-2 mb-8 text-muted-foreground">{s.intro}</p>
      <dl className="divide-y rounded-xl border text-sm">
        {rows.map(([k, v]) => (
          <div key={k} className="flex justify-between gap-4 px-5 py-4"><dt className="font-semibold">{k}</dt><dd className="break-all text-right">{v}</dd></div>
        ))}
        <div className="flex items-center justify-between gap-4 px-5 py-4"><dt className="font-semibold">{t.nav.language}</dt><dd><LanguageSwitcher /></dd></div>
      </dl>
      <Button onClick={() => openUserProfile()} className="mt-6 h-11 rounded-lg px-5 font-bold">{s.edit}</Button>
    </div>
  );
}
