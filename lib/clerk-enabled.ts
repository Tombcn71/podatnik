/** Clerk staat aan zodra de sleutels er zijn. Zonder sleutels blijft de demo gewoon werken (zonder inloggen). */
export const CLERK_ENABLED = !!process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY;
