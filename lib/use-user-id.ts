"use client";

import { useAuth } from "@clerk/nextjs";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";

/** Clerk-gebruikers-id (voor het uploadpad), of null zonder login. */
export const useUserId: () => string | null = CLERK_ENABLED ? () => useAuth().userId ?? null : () => null;
