"use client";

import { useAuth } from "@clerk/nextjs";
import { AUTH_OFF } from "@/lib/auth-off";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";

/** Clerk-gebruikers-id (voor het uploadpad), of null zonder login. */
export const useUserId: () => string | null = AUTH_OFF ? () => "gast-klant" : CLERK_ENABLED ? () => useAuth().userId ?? null : () => null;
