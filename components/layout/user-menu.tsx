"use client";

import { useClerk, useUser } from "@clerk/nextjs";
import { BriefcaseIcon, GlobeIcon, LogOutIcon, SettingsIcon, UserIcon } from "lucide-react";
import Link from "next/link";
import { useHref, useLocale } from "@/components/providers/locale-provider";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { DropdownMenu, DropdownMenuContent, DropdownMenuGroup, DropdownMenuItem, DropdownMenuLabel, DropdownMenuSeparator, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useOffice } from "@/lib/use-office";

/** Uitklapmenu bij de profielfoto: werkscherm, accountinstellingen en uitloggen. */
export function UserMenu() {
  const { t } = useLocale();
  const href = useHref();
  const { user } = useUser();
  const { signOut, openUserProfile } = useClerk();
  const office = useOffice();
  const email = user?.primaryEmailAddress?.emailAddress ?? "";
  const initial = (user?.firstName ?? email ?? "?").slice(0, 1).toUpperCase();

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={t.nav.account} className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-ring/40">
        <Avatar className="size-10">
          <AvatarImage src={user?.imageUrl} alt="" />
          <AvatarFallback>{initial}</AvatarFallback>
        </Avatar>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" sideOffset={8} className="w-60">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="truncate text-sm font-semibold text-foreground">{user?.fullName || email}</DropdownMenuLabel>
          {user?.fullName && <DropdownMenuLabel className="-mt-1 truncate">{email}</DropdownMenuLabel>}
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href={href(office ? "/admin" : "/account")} />} className="py-2">
          {office ? <BriefcaseIcon /> : <UserIcon />}
          {office ? t.office.nav : t.nav.account}
        </DropdownMenuItem>
        <DropdownMenuItem render={<Link href={href("/")} />} className="py-2">
          <GlobeIcon />
          {t.app.website}
        </DropdownMenuItem>
        <DropdownMenuItem onClick={() => openUserProfile()} className="py-2">
          <SettingsIcon />
          {t.nav.settings}
        </DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onClick={() => signOut({ redirectUrl: href("/") })} className="py-2">
          <LogOutIcon />
          {t.nav.signOut}
        </DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
