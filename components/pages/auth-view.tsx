"use client";

import { SignIn, SignUp } from "@clerk/nextjs";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { useHref } from "@/components/providers/locale-provider";

export function AuthView({ mode }: { mode: "sign-in" | "sign-up" }) {
  const href = useHref();
  if (!CLERK_ENABLED) return <p className="mx-auto max-w-page px-5 py-16 text-muted-foreground md:px-9">Clerk staat nog niet aan: sleutels ontbreken.</p>;
  return (
    <div className="mx-auto flex w-full max-w-page justify-center px-5 py-12 md:px-9 md:py-16">
      {mode === "sign-in" ? (
        <SignIn path={href("/sign-in")} routing="path" signUpUrl={href("/sign-up")} />
      ) : (
        <SignUp path={href("/sign-up")} routing="path" signInUrl={href("/sign-in")} />
      )}
    </div>
  );
}
