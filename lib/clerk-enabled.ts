/** Clerk staat aan zodra de sleutels er zijn. Zonder sleutels blijft de demo gewoon werken (zonder inloggen). */
import { AUTH_OFF } from "@/lib/auth-off";

export const CLERK_ENABLED = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY && !AUTH_OFF;
/** Er zijn accounts (Clerk of de tijdelijke gastgebruikers): dossiers gaan naar de database. */
export const HAS_ACCOUNTS = CLERK_ENABLED || AUTH_OFF;
