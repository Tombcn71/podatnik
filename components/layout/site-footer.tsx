"use client";

import Link from "next/link";
import { useHref, useLocale } from "@/components/providers/locale-provider";

export function SiteFooter() {
  const { t } = useLocale();
  const href = useHref();
  return (
    <footer className="border-t py-9 text-xs text-muted-foreground">
      <div className="mx-auto flex max-w-page flex-wrap justify-between gap-5 px-5 md:px-9">
        <span>{t.footer.copyright}</span>
        <nav className="flex gap-6 font-semibold" aria-label="Footer">
          <Link href={href("/help")} className="hover:text-foreground">{t.footer.help}</Link>
          <Link href={href("/privacy")} className="hover:text-foreground">{t.footer.privacy}</Link>
          <Link href={href("/")} className="hover:text-foreground">{t.footer.home}</Link>
        </nav>
      </div>
    </footer>
  );
}
