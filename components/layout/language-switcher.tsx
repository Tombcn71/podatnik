"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { defaultLocale, locales } from "@/lib/i18n/config";
import { useLocale } from "@/components/providers/locale-provider";
import { cn } from "@/lib/utils";

export function LanguageSwitcher({ className }: { className?: string }) {
  const { locale, t } = useLocale();
  const pathname = usePathname() || "/";
  const segments = pathname.split("/").filter(Boolean);
  const rest = (locale === defaultLocale ? segments : segments.slice(1)).join("/");
  return (
    <div role="group" aria-label={t.nav.language} className={cn("inline-flex rounded-lg border p-0.5 text-xs font-bold", className)}>
      {locales.map((l) => (
        <Link
          key={l}
          href={l === defaultLocale ? `/${rest}` : `/${l}${rest ? `/${rest}` : ""}`}
          hrefLang={l}
          lang={l}
          aria-current={l === locale ? "true" : undefined}
          className={cn("rounded-md px-2.5 py-1.5 uppercase", l === locale ? "bg-primary text-primary-foreground" : "text-muted-foreground hover:text-foreground")}
        >
          {l}
        </Link>
      ))}
    </div>
  );
}
