/**
 * Website Sign in hands off to the workspace (ADR-030, PLAT-223).
 * Client-safe: read `process.env.NEXT_PUBLIC_WORKSPACE_ORIGIN` as a static member
 * so Next inlines it in the browser bundle.
 */

export function workspaceOrigin(): string | undefined {
  const value = process.env.NEXT_PUBLIC_WORKSPACE_ORIGIN?.trim().replace(/\/$/, "");
  return value || undefined;
}

export function workspaceLoginHref(currentUrl: string, fallback = "/login"): string {
  const origin = workspaceOrigin();
  if (!origin || !currentUrl) return fallback;
  return `${origin}/login?next=${encodeURIComponent(currentUrl)}`;
}

export function workspaceAccountHref(fallback = "/account"): string {
  return workspaceOrigin() ?? fallback;
}

/** A workspace path such as `/requests`, or `fallback` when the origin is unset. */
export function workspaceHref(path: string, fallback: string): string {
  const origin = workspaceOrigin();
  if (!origin) return fallback;
  const suffix = path.startsWith("/") ? path : `/${path}`;
  return `${origin}${suffix}`;
}

export function workspaceSignUpHref(fallback = "/sign-up"): string {
  return workspaceHref("/sign-up", fallback);
}

const WORKSPACE_AUTH_PATHS = new Set([
  "/login",
  "/sign-up",
  "/verify",
  "/forgot-password",
  "/reset-password",
]);

function searchParamsOf(search: string): URLSearchParams {
  return new URLSearchParams(search.startsWith("?") ? search.slice(1) : search);
}

/** Same-origin website path or URL, rewritten as an absolute website URL. */
export function absoluteWebsiteReturn(next: string | null, websiteOrigin: string): string | null {
  if (!next || !websiteOrigin) return null;
  if (next.startsWith("/") && !next.startsWith("//") && !next.includes("\\")) {
    return `${websiteOrigin}${next}`;
  }
  try {
    const url = new URL(next);
    if (url.origin === websiteOrigin) return url.toString();
  } catch {
    return null;
  }
  return null;
}

/**
 * Leftover website auth and account URLs bounce to the workspace when the origin
 * is set (ADR-030). Bookmarks and other marketing paths stay on the website.
 */
export function workspaceHandoffUrl(
  pathname: string,
  search: string,
  websiteOrigin: string,
): string | null {
  const origin = workspaceOrigin();
  if (!origin) return null;

  const path =
    pathname.length > 1 && pathname.endsWith("/") ? pathname.slice(0, -1) : pathname;

  if (path === "/account") return `${origin}/`;
  if (path === "/account/profile") return `${origin}/settings/profile`;
  if (path === "/account/requests") return `${origin}/requests`;
  const requestDetail = path.match(/^\/account\/requests\/([^/]+)$/);
  if (requestDetail) return `${origin}/requests/${requestDetail[1]}`;

  if (!WORKSPACE_AUTH_PATHS.has(path)) return null;

  const dest = new URL(path, `${origin}/`);
  const params = searchParamsOf(search);
  if (path === "/login" || path === "/sign-up") {
    const next = absoluteWebsiteReturn(params.get("next"), websiteOrigin);
    if (next) dest.searchParams.set("next", next);
    const email = params.get("email");
    if (path === "/sign-up" && email) dest.searchParams.set("email", email);
    return dest.toString();
  }
  dest.search = params.toString() ? `?${params.toString()}` : "";
  return dest.toString();
}

/** Navigate to workspace sign-in. Returns false when the origin is unset (local fallback). */
export function goToWorkspaceSignIn(currentUrl?: string): boolean {
  const origin = workspaceOrigin();
  if (!origin || typeof window === "undefined") return false;
  const next = currentUrl || window.location.href;
  window.location.assign(`${origin}/login?next=${encodeURIComponent(next)}`);
  return true;
}
