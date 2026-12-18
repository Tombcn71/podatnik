"use client";

import { useUser } from "@clerk/nextjs";
import { usePathname } from "next/navigation";
import { AUTH_OFF } from "@/lib/auth-off";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";

/** true als de ingelogde gebruiker boekhouder is (rol in Clerk). */
export const useOffice: () => boolean = AUTH_OFF ? () => /\/admin(\/|$)/.test(usePathname() ?? "") : CLERK_ENABLED ? () => useUser().user?.publicMetadata?.role === "boekhouder" : () => false;
