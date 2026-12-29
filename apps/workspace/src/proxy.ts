import { NextResponse, type NextRequest } from "next/server";
import { LINK_ACCOUNT_NOTICE } from "@/lib/auth/account-link-core";
import { noticeCode } from "@/lib/auth/google-sign-in-core";
import { REQUEST_ID_HEADER, newRequestId } from "@/lib/observability/request-id";
import { refreshHref, safeNext } from "@/lib/workspace/routes";

/** Pages a signed-out visitor may open. */
const PUBLIC_PATHS = ["/login", "/sign-up", "/verify", "/link-account", "/forgot-password", "/reset-password"];

/**
 * Four jobs, none of them authorization (`lib/auth/session.ts` checks the session with the
 * API on every page):
 * - A visitor with no session cookie at all goes straight to sign-in with a real 307, instead
 *   of the page starting to stream and redirecting from inside it.
 * - An expired access token is renewed before the page renders. A redirect from inside the page
 *   leaves an in-app click on an empty page (PLAT-229).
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
const GOOGLE_RETURN = "pfws_google_return";

export function proxy(request: NextRequest) {
  const requestId = newRequestId();
  const response = route(request, requestId);
  response.headers.set(REQUEST_ID_HEADER, requestId);
  return response;
}

/** Same rule as `readSession().expired`: no access token, or under 30 seconds left. */
function accessExpired(request: NextRequest): boolean {
  const expiresAt = Number(request.cookies.get("pfws_expires_at")?.value) || 0;
  return !request.cookies.get("pfws_access")?.value || expiresAt <= Date.now() + 30_000;
}

function route(request: NextRequest, requestId: string): NextResponse {
  const { pathname, search } = request.nextUrl;
  const notice = request.cookies.get(GOOGLE_NOTICE)?.value;
  if (pathname === "/login" && notice) {
    // Read once: show it as ?google=<code>, as when no Cognito logout was needed, or go on to
    // /link-account when the API offered to link Google to an existing account.
    const login = new URL("/login", request.url);
    const code = noticeCode(notice);
    if (code) login.searchParams.set("google", code);
    const rawNext = request.nextUrl.searchParams.get("next") ?? request.cookies.get(GOOGLE_RETURN)?.value;
    const next = rawNext ? safeNext(rawNext, "") : "";
    if (next) login.searchParams.set("next", next);
    const response = NextResponse.redirect(code === LINK_ACCOUNT_NOTICE ? new URL("/link-account", request.url) : login);
    response.cookies.delete({ name: GOOGLE_NOTICE, path: "/login" });
    response.cookies.delete({ name: GOOGLE_RETURN, path: "/login" });
    return response;
  }
  const isPublic = PUBLIC_PATHS.some((path) => pathname === path || pathname.startsWith(`${path}/`));
  const hasSession = request.cookies.has("pfws_access") || request.cookies.has("pfws_refresh");
  if (!isPublic && !hasSession) {
    const login = new URL("/login", request.url);
    if (pathname !== "/") login.searchParams.set("next", `${pathname}${search}`);
    return NextResponse.redirect(login);
  }
  // Only page loads: redirecting a server action (POST) would lose what the buyer submitted.
  if (!isPublic && request.method === "GET" && accessExpired(request)) {
    return NextResponse.redirect(new URL(refreshHref(`${pathname}${search}`), request.url));
  }
  const forwarded = new Headers(request.headers);
  forwarded.set("x-workspace-path", `${pathname}${search}`);
  forwarded.set(REQUEST_ID_HEADER, requestId);
  return NextResponse.next({ request: { headers: forwarded } });
}

export const config = {
  matcher: ["/((?!_next/|api/|auth/|health|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)"],
};
