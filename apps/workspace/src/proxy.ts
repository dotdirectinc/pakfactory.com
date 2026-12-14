import { NextResponse, type NextRequest } from "next/server";
import { noticeCode } from "@/lib/auth/google-sign-in-core";
import { REQUEST_ID_HEADER, newRequestId } from "@/lib/observability/request-id";

/** Pages a signed-out visitor may open. */
const PUBLIC_PATHS = ["/login", "/sign-up", "/verify", "/forgot-password", "/reset-password"];

/**
 * Three jobs, none of them authorization (`lib/auth/session.ts` checks the session with the
 * API on every page):
 * - A visitor with no session cookie at all goes straight to sign-in with a real 307, instead
 *   of the page starting to stream and redirecting from inside it.
 * - Every page gets the requested path as `x-workspace-path`, so an expired session can be
 *   sent to sign-in or refresh and brought back to the same page (PLAT-122).
 * - A failed Google sign-in's reason, carried across Cognito's logout in a cookie, becomes
 *   `/login?google=<code>` once.
 * It also gives every request a new `x-request-id` (PLAT-139), replacing any value the browser sent:
 * forwarded to the page or action (where `customerApi` sends it on to Business Services) and returned
 * on every response, redirects included.
 */
/** Set by /auth/callback when a Google sign-in fails and Cognito's logout sends the buyer to /login. */
const GOOGLE_NOTICE = "pfws_google_notice";

export function proxy(request: NextRequest) {
  const requestId = newRequestId();
  const response = route(request, requestId);
  response.headers.set(REQUEST_ID_HEADER, requestId);
  return response;
}

function route(request: NextRequest, requestId: string): NextResponse {
  const { pathname, search } = request.nextUrl;
  const notice = request.cookies.get(GOOGLE_NOTICE)?.value;
  if (pathname === "/login" && notice) {
    // Read once: show it as ?google=<code>, as when no Cognito logout was needed.
    const login = new URL("/login", request.url);
    const code = noticeCode(notice);
    if (code) login.searchParams.set("google", code);
    const response = NextResponse.redirect(login);
    response.cookies.delete({ name: GOOGLE_NOTICE, path: "/login" });
    return response;
  }
  const isPublic = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const hasSession = request.cookies.has("pfws_access") || request.cookies.has("pfws_refresh");
  if (!isPublic && !hasSession) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  const forwarded = new Headers(request.headers);
  forwarded.set("x-workspace-path", `${pathname}${search}`);
  forwarded.set(REQUEST_ID_HEADER, requestId);
  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = {
  matcher: ["/((?!_next/|api/|auth/|health|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
