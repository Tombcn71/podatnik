"use client";

import { ChevronDownIcon, FilePlusIcon, FileTextIcon, FolderIcon, HandCoinsIcon, HistoryIcon, LayoutDashboardIcon, PlayCircleIcon, PlugIcon, SettingsIcon, UsersIcon } from "lucide-react";
import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { Suspense, type ReactNode } from "react";
import { Logo } from "@/components/brand/logo";
import { LanguageSwitcher } from "@/components/layout/language-switcher";
import { UserMenu } from "@/components/layout/user-menu";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { useEffect } from "react";
import { Sidebar, SidebarContent, SidebarGroup, SidebarGroupContent, SidebarGroupLabel, SidebarHeader, SidebarInset, SidebarMenu, SidebarMenuButton, SidebarMenuItem, SidebarProvider, SidebarRail, SidebarTrigger, useSidebar } from "@/components/ui/sidebar";
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from "@/components/ui/collapsible";
import { TooltipProvider } from "@/components/ui/tooltip";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { useOffice } from "@/lib/use-office";

const ACTIVE = "h-11 rounded-lg px-3 font-semibold text-foreground/80 data-active:bg-sidebar-accent data-active:font-bold data-active:text-navy data-active:shadow-[inset_3px_0_0_var(--brand-orange)] data-active:hover:bg-sidebar-accent data-active:hover:text-navy";
const LABEL = "w-full cursor-pointer gap-2 text-[11px] font-extrabold tracking-[0.12em] text-navy uppercase before:size-2 before:rounded-full before:bg-brand-orange before:content-['']";

type Item = { to: string; label: string; icon: ReactNode; active: boolean };

function AppSidebar() {
  const { t } = useLocale();
  const href = useHref();
  const office = useOffice();
  const pathname = usePathname() || "/";
  const tab = useSearchParams().get("tab");
  const here = (to: string, exact = false) => (exact ? pathname === href(to) : pathname === href(to) || pathname.startsWith(`${href(to)}/`));
  const m = t.office.m;

  const groups: { label: string; items: Item[] }[] = office
    ? [
        {
          label: m.groupWork,
          items: [
            { to: "/admin", label: m.overview, icon: <LayoutDashboardIcon />, active: here("/admin", true) },
            { to: "/admin/dossiers", label: m.dossiers, icon: <FolderIcon />, active: here("/admin/dossiers") },
            { to: "/admin/clients", label: m.clients, icon: <UsersIcon />, active: here("/admin/clients") },
            { to: "/admin/documents", label: m.documents, icon: <FileTextIcon />, active: here("/admin/documents") },
            { to: "/admin/requests", label: m.requests, icon: <HandCoinsIcon />, active: here("/admin/requests") },
            { to: "/admin/demo", label: m.demo, icon: <PlayCircleIcon />, active: here("/admin/demo") },
          ],
        },
        {
          label: m.groupAdmin,
          items: [
            { to: "/admin/connections", label: m.connections, icon: <PlugIcon />, active: here("/admin/connections") },
            { to: "/admin/log", label: m.log, icon: <HistoryIcon />, active: here("/admin/log") },
            { to: "/settings", label: m.settings, icon: <SettingsIcon />, active: here("/settings") },
          ],
        },
      ]
    : [
        {
          label: t.nav.account,
          items: [
            { to: "/account", label: t.account.tabs.overview, icon: <LayoutDashboardIcon />, active: here("/account", true) && tab !== "cases" },
            { to: "/account?tab=cases", label: t.account.tabs.cases, icon: <FolderIcon />, active: here("/account", true) && tab === "cases" },
          ],
        },
        {
          label: t.nav.guides,
          items: [
            { to: "/tax", label: t.account.newTax, icon: <FilePlusIcon />, active: here("/tax") },
            { to: "/debt", label: t.account.newDebt, icon: <HandCoinsIcon />, active: here("/debt") },
            { to: "/settings", label: m.settings, icon: <SettingsIcon />, active: here("/settings") },
          ],
        },
      ];

  return (
    <Sidebar collapsible="icon">
      <SidebarHeader className="px-5 pt-6 pb-4">
        <Link href={href(office ? "/admin" : "/account")} aria-label="Podatnik.nl" className="block w-40 group-data-[collapsible=icon]:hidden">
          <Logo />
        </Link>
      </SidebarHeader>
      <SidebarContent className="gap-1 px-3 py-2">
        {groups.map((g) => (
          <Collapsible key={g.label} defaultOpen className="group/collapsible">
            <SidebarGroup className="p-0">
              <SidebarGroupLabel render={<CollapsibleTrigger />} className={LABEL}>
                {g.label}
                <ChevronDownIcon className="ml-auto size-4 transition-transform group-data-[open]/collapsible:rotate-180" />
              </SidebarGroupLabel>
              <CollapsibleContent>
                <SidebarGroupContent>
                  <SidebarMenu className="gap-1">
                    {g.items.map((i) => (
                      <SidebarMenuItem key={i.to}>
                        <SidebarMenuButton isActive={i.active} tooltip={i.label} render={<Link href={href(i.to)} />} className={ACTIVE}>
                          {i.icon}
                          <span>{i.label}</span>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    ))}
                  </SidebarMenu>
                </SidebarGroupContent>
              </CollapsibleContent>
            </SidebarGroup>
          </Collapsible>
        ))}
      </SidebarContent>
      <SidebarRail />
    </Sidebar>
  );
}

/** Grote formulieren (zoals de demo) krijgen de volle breedte: de zijbalk klapt dan in. */
function AutoCollapse() {
  const pathname = usePathname() || "";
  const { setOpen } = useSidebar();
  const wide = pathname.endsWith("/admin/demo");
  useEffect(() => {
    if (wide) setOpen(false);
  }, [wide, setOpen]);
  return null;
}

export function AppShell({ children }: { children: ReactNode }) {
  return (
    <TooltipProvider>
      <SidebarProvider>
        <AutoCollapse />
        <Suspense>
          <AppSidebar />
        </Suspense>
        <SidebarInset>
          <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b bg-background px-5">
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
