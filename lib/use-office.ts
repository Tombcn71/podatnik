"use client";

import { useUser } from "@clerk/nextjs";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";

/** true als de ingelogde gebruiker boekhouder is (rol in Clerk). */
export const useOffice: () => boolean = CLERK_ENABLED ? () => useUser().user?.publicMetadata?.role === "boekhouder" : () => false;
