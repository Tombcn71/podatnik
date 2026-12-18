"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { FilePlusIcon, FolderIcon, GlobeIcon, HandCoinsIcon, LayoutDashboardIcon, LogOutIcon, SettingsIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { UserMenu } from "@/components/layout/user-menu";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger } from "@/components/ui/sidebar";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { useOffice } from "@/lib/use-office";

const ACTIVE = "h-10 rounded-lg font-semibold data-active:bg-navy data-active:font-bold data-active:text-white data-active:hover:bg-navy data-active:hover:text-white";
const LABEL = "gap-2 text-[11px] font-extrabold tracking-[0.12em] text-navy uppercase before:size-2 before:rounded-full before:bg-brand-orange before:content-['']";

type Item = { to: string; label: string; icon: ReactNode; active: boolean };

function AppSidebar() {
  const { t } = useLocale();
  const href = useHref();
  const office = useOffice();
  const pathname = usePathname() || "/";
  const tab = useSearchParams().get("tab");
  const { openUserProfile, signOut } = useClerk();
  const { user } = useUser();
  const isHere = (to: string) => pathname === href(to) || pathname.startsWith(`${href(to)}/`);

  const items: Item[] = office
    ? [{ to: "/admin", label: t.office.dossiers, icon: <FolderIcon />, active: isHere("/admin") }]
    : [
        { to: "/account", label: t.account.tabs.overview, icon: <LayoutDashboardIcon />, active: isHere("/account") && tab !== "cases" },
        { to: "/account?tab=cases", label: t.account.tabs.cases, icon: <FolderIcon />, active: isHere("/account") && tab === "cases" },
      ];
  const actions: Item[] = office
    ? []
    : [
        { to: "/tax", label: t.account.newTax, icon: <FilePlusIcon />, active: false },
        { to: "/debt", label: t.account.newDebt, icon: <HandCoinsIcon />, active: false },
      ];

  const link = (i: Item) => (
    <SidebarMenuItem key={i.to}>
      <SidebarMenuButton isActive={i.active} tooltip={i.label} render={<Link href={href(i.to)} />} className={ACTIVE}>
        {i.icon}
        <span>{i.label}</span>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="border-b px-4 py-4">
        <Link href={href(office ? "/admin" : "/account")} aria-label="Podatnik.nl" className="block w-40 group-data-[collapsible=icon]:hidden">
          <Logo />
        </Link>
      </SidebarHeader>
      <SidebarContent>
        <SidebarGroup>
          <SidebarGroupLabel className={LABEL}>{office ? t.office.nav : t.nav.account}</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>{items.map(link)}</SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        {actions.length > 0 && (
          <SidebarGroup>
            <SidebarGroupContent>
              <SidebarMenu>{actions.map(link)}</SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        )}
      </SidebarContent>
      <SidebarFooter>
        <SidebarMenu>
          <SidebarMenuItem>
            <SidebarMenuButton tooltip={t.app.website} render={<Link href={href("/")} />} className="h-10 rounded-lg">
              <GlobeIcon />
              <span>{t.app.website}</span>
            </SidebarMenuButton>
          </SidebarMenuItem>
          {CLERK_ENABLED && (
            <>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip={t.nav.settings} onClick={() => openUserProfile()} className="h-10 rounded-lg">
                  <SettingsIcon />
                  <span>{t.nav.settings}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton tooltip={t.nav.signOut} onClick={() => signOut({ redirectUrl: href("/") })} className="h-10 rounded-lg">
                  <LogOutIcon />
                  <span className="truncate">{t.nav.signOut}{user?.primaryEmailAddress ? ` · ${user.primaryEmailAddress.emailAddress}` : ""}</span>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </>
          )}
        </SidebarMenu>
      </SidebarFooter>
      <SidebarRail />
    </Sidebar>
  );
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <Suspense>
          <AppSidebar />
        </Suspense>
        <SidebarInset>
          <header className="sticky top-0 z-30 flex h-14 items-center gap-3 border-b bg-background px-4">
            <SidebarTrigger aria-label="Menu" />
            <div className="ml-auto flex items-center gap-2">
              <LanguageSwitcher />
              {CLERK_ENABLED && <UserMenu />}
            </div>
          </header>
          <div className="flex-1">{children}</div>
        </SidebarInset>
      </SidebarProvider>
    </TooltipProvider>
  );
}
