import { clerkMiddleware } from "@clerk/nextjs/server";
import { NextResponse, type NextRequest } from "next/server";
import { CLERK_ENABLED } from "@/lib/clerk-enabled";
import { defaultLocale, isLocale } from "@/lib/i18n/config";

/**
 * Taalroutering + Clerk-sessie. De toegangscontrole staat per pagina (zie lib/require-user.ts).
 * De standaardtaal (Pools) heeft geen voorvoegsel: "/" is de Poolse homepage.
 * Andere talen staan onder hun eigen voorvoegsel, bijvoorbeeld "/nl".
 */
function routeByLocale(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const first = pathname.split("/")[1] ?? "";
  const url = request.nextUrl.clone();

  // API-routes hebben geen taalvoorvoegsel.
  if (first === "api" || first === "trpc") return NextResponse.next();

  if (first === defaultLocale) {
    // /pl/... bestaat niet meer als zichtbaar adres.
    url.pathname = pathname.slice(defaultLocale.length + 1) || "/";
    return NextResponse.redirect(url, 308);
  }

  if (isLocale(first)) return NextResponse.next();

  url.pathname = `/${defaultLocale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.rewrite(url);
}

export default CLERK_ENABLED ? clerkMiddleware((_auth, request) => routeByLocale(request)) : routeByLocale;

export const config = {
  matcher: ["/((?!_next|.*\\..*).*)", "/(api|trpc)(.*)"],
};
