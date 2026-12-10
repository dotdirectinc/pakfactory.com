import { NextResponse, type NextRequest } from "next/server";

/** Pages a signed-out visitor may open. */
const PUBLIC_PATHS = ["/login", "/sign-up", "/verify", "/forgot-password", "/reset-password"];

/**
 * Two jobs, neither of them authorization (`lib/auth/session.ts` checks the session with the
 * API on every page):
 * - A visitor with no session cookie at all goes straight to sign-in with a real 307, instead
 *   of the page starting to stream and redirecting from inside it.
 * - Every page gets the requested path as `x-workspace-path`, so an expired session can be
 *   sent to sign-in or refresh and brought back to the same page (PLAT-122).
 */
export function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const isPublic = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const hasSession = request.cookies.has("pfws_access") || request.cookies.has("pfws_refresh");
  if (!isPublic && !hasSession) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  const forwarded = new Headers(request.headers);
  forwarded.set("x-workspace-path", `${pathname}${search}`);
  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = {
  matcher: ["/((?!_next/|api/|auth/|health|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
