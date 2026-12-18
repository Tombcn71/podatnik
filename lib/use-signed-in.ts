"use client";

import { useAuth } from "@clerk/nextjs";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";

/** true zodra de gebruiker is ingelogd. Zonder Clerk-sleutels (lokale demo) geldt iedereen als ingelogd. */
export const useSignedIn: () => boolean | undefined = CLERK_ENABLED
  ? () => {
      const { isLoaded, isSignedIn } = useAuth();
      return isLoaded ? !!isSignedIn : undefined; // undefined = nog aan het laden
    }
  : () => true;
