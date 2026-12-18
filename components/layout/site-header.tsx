"use client";

import { UserButton, useAuth, useUser } from "@clerk/nextjs";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import Link from "next/link";
import { MenuIcon } from "lucide-react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { buttonVariants } from "@/components/ui/button";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

function OfficeLink() {
  const { user } = useUser();
  const { t } = useLocale();
  const href = useHref();
  return (
    <>
      {user?.publicMetadata?.role === "boekhouder" && (
        <Link href={href("/admin")} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-10 rounded-lg px-4 text-xs font-bold")}>{t.office.nav}</Link>
      )}
      <UserButton />
    </>
  );
}

function HeaderUser() {
  const { isSignedIn, isLoaded } = useAuth();
  const { t } = useLocale();
  const href = useHref();
  if (!isLoaded) return null;
  if (isSignedIn) return <OfficeLink />;
  return (
    <Link href={href("/sign-in")} className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-10 rounded-lg px-4 text-xs font-bold")}>
      {t.nav.signIn}
    </Link>
  );
}

export function SiteHeader() {
  const { t } = useLocale();
  const href = useHref();
  const links = [
    { to: "/category/podatki", label: t.nav.taxes },
    { to: "/category/dodatki", label: t.nav.benefits },
    { to: "/category/uwv", label: t.nav.uwv },
    { to: "/category/svb", label: t.nav.svb },
    { to: "/category/gemeente", label: t.nav.gemeente },
    { to: "/knowledge", label: t.nav.guides },
  ];
  return (
    <header className="sticky top-0 z-40 border-b bg-background">
      <div className="mx-auto flex h-20 max-w-page items-center justify-between gap-4 px-5 md:px-9">
        <Link href={href("/")} aria-label={t.nav.home} className="w-36 shrink-0 md:w-44">
          <Logo />
        </Link>
        <nav className="hidden items-center gap-6 text-[13px] font-bold lg:flex" aria-label="Hoofdmenu">
          {links.map((l) => (
            <Link key={l.to} href={href(l.to)} className="py-1.5 hover:text-navy">
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher className="hidden sm:inline-flex" />
          <Link href={href("/account")} className={cn(buttonVariants({ size: "lg" }), "h-10 rounded-lg px-4 text-xs font-bold")}>
            {t.nav.account} ↗
          </Link>
          {CLERK_ENABLED && <HeaderUser />}
          <Sheet>
            <SheetTrigger className={cn(buttonVariants({ variant: "outline", size: "icon-lg" }), "size-10 lg:hidden")} aria-label={t.nav.menu}>
              <MenuIcon />
            </SheetTrigger>
            <SheetContent side="right" className="w-72">
              <SheetTitle className="px-4 pt-4 text-base font-bold">{t.nav.menu}</SheetTitle>
              <nav className="flex flex-col gap-1 p-4" aria-label="Mobiel menu">
                {links.map((l) => (
                  <SheetClose key={l.to} render={<Link href={href(l.to)} />} className="rounded-lg px-3 py-3 text-sm font-bold hover:bg-muted">
                    {l.label}
                  </SheetClose>
                ))}
              </nav>
              <div className="px-4">
                <LanguageSwitcher />
              </div>
            </SheetContent>
          </Sheet>
        </div>
      </div>
    </header>
  );
}
