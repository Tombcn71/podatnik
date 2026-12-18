import { ClerkProvider } from "@clerk/nextjs";
import { nlNL, plPL } from "@clerk/localizations";
import type { Metadata } from "next";
import { Plus_Jakarta_Sans } from "next/font/google";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Assistant } from "@/components/assistant/assistant";
import { SiteFooter } from "@/components/layout/site-footer";
import { SiteHeader } from "@/components/layout/site-header";
import { DemoProvider } from "@/components/providers/demo-provider";
import { LocaleProvider } from "@/components/providers/locale-provider";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { isLocale, locales } from "@/lib/i18n/config";
import { getDictionary } from "@/lib/i18n/dictionaries";
import "../globals.css";

const jakarta = Plus_Jakarta_Sans({
  variable: "--font-jakarta",
  subsets: ["latin", "latin-ext"],
  weight: ["400", "500", "600", "700", "800"],
});

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }));
}

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const t = getDictionary(locale);
  return { title: t.meta.title, description: t.meta.description };
}

export default async function LocaleLayout({ children, params }: { children: ReactNode; params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const dictionary = getDictionary(locale);

  const prefix = locale === "pl" ? "" : `/${locale}`;
  const page = (
    <html lang={locale} className={`${jakarta.variable} h-full`}>
      <body className="flex min-h-full flex-col">
        <LocaleProvider locale={locale} dictionary={dictionary}>
          <DemoProvider>
            <div className="border-b bg-muted px-3 py-2 text-center text-[11px] font-semibold tracking-wide text-muted-foreground">{dictionary.demoBar}</div>
            <SiteHeader />
            <main className="flex-1">{children}</main>
            <SiteFooter />
            <Assistant />
          </DemoProvider>
        </LocaleProvider>
      </body>
    </html>
  );

  if (!CLERK_ENABLED) return page;
  return (
    <ClerkProvider
      localization={locale === "pl" ? plPL : nlNL}
      signInUrl={`${prefix}/sign-in`}
      signUpUrl={`${prefix}/sign-up`}
      signInFallbackRedirectUrl={`${prefix}/account`}
      signUpFallbackRedirectUrl={`${prefix}/account`}
      afterSignOutUrl={prefix || "/"}
      appearance={{ variables: { colorPrimary: "#111111", colorForeground: "#111111", borderRadius: "8px", fontFamily: "var(--font-jakarta), system-ui, sans-serif" } }}
    >
      {page}
    </ClerkProvider>
  );
}
