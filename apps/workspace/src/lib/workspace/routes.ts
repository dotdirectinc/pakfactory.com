/** Typed route registry for @pakfactory/workspace. */
export const WORKSPACE_ROUTES = {
  home: "/",
  requests: "/requests",
  settings: "/settings",
  settingsProfile: "/settings/profile",
  onboarding: "/onboarding",
  health: "/health",
  login: "/login",
  signUp: "/sign-up",
  verify: "/verify",
  linkAccount: "/link-account",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  refresh: "/auth/refresh",
  continue: "/auth/continue",
  signOut: "/auth/sign-out",
  googleCallback: "/auth/callback",
  googleLinkCallback: "/auth/google/link/callback",
} as const;

/** Pages on the PakFactory website (another host). */
export const WEBSITE_ROUTES = {
  // The new website's request form. It is on staging until launch; then https://pakfactory.com/request.
  request: "https://staging.pakfactory.com/request",
} as const;

export function requestDetailHref(id: string): string {
  return `${WORKSPACE_ROUTES.requests}/${id}`;
}

function isOnboardingPath(value: string): boolean {
  const path = value.split("?")[0] ?? value;
  return path === WORKSPACE_ROUTES.onboarding || path.startsWith(`${WORKSPACE_ROUTES.onboarding}/`);
}

type EnvMap = { readonly [key: string]: string | undefined };

/** Hosts allowed as an absolute return URL after sign-in (PLAT-304). Empty keeps relative paths only. */
export function allowedReturnHosts(env: EnvMap = process.env): string[] {
  return (env.WORKSPACE_ALLOWED_RETURN_HOSTS ?? "")
    .split(",")
    .map((host) => host.trim().toLowerCase())
    .filter(Boolean);
}

function isSafeRelativePath(value: string): boolean {
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return false;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return false;
  if (isOnboardingPath(value)) return false;
  return true;
}

function allowedAbsoluteUrl(value: string, hosts: readonly string[]): string | null {
  if (hosts.length === 0) return null;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value) || value.includes("\\")) return null;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  const localHttp = url.protocol === "http:" && url.hostname === "localhost";
  if (url.protocol !== "https:" && !localHttp) return null;
  if (url.username || url.password) return null;
  if (!hosts.includes(url.hostname.toLowerCase())) return null;
  return url.toString();
}

/** True when `next` is an allowed absolute website URL, not a workspace path. */
export function isAllowedWebsiteReturn(value: string, env: EnvMap = process.env): boolean {
  return allowedAbsoluteUrl(value, allowedReturnHosts(env)) !== null;
}

/**
 * A relative, single-slash path, or an absolute URL on an allowed website host, or the fallback.
 * Rejects open redirects: `//host` and `/\host` (browsers treat a backslash like a slash), and
 * control characters browsers strip before parsing. Also rejects `/onboarding` (old set-up links
 * redirect from there), so it never redirects to itself. With no allow-list, behaviour matches
 * the previous relative-only rule (PLAT-304).
 */
export function safeNext(value: string | null | undefined, fallback: string = WORKSPACE_ROUTES.home): string {
  if (!value) return fallback;
  if (isSafeRelativePath(value)) return value;
  return allowedAbsoluteUrl(value, allowedReturnHosts()) ?? fallback;
}

export const loginHref = (next?: string) =>
  next ? `${WORKSPACE_ROUTES.login}?next=${encodeURIComponent(next)}` : WORKSPACE_ROUTES.login;

/** Sign-in with a Google failure code, keeping an allowed return URL when one is present. */
export function loginGoogleHref(code: string, next?: string | null): string {
  const params = new URLSearchParams();
  params.set("google", code);
  if (next) {
    const safe = safeNext(next, "");
    if (safe) params.set("next", safe);
  }
  return `${WORKSPACE_ROUTES.login}?${params.toString()}`;
}

/** Sign-in with the "your session expired" notice, returning to `next`. */
export const expiredHref = (next: string) =>
  `${WORKSPACE_ROUTES.login}?notice=expired&next=${encodeURIComponent(next)}`;

export const refreshHref = (next: string) => `${WORKSPACE_ROUTES.refresh}?next=${encodeURIComponent(next)}`;

export const continueHref = (next: string) => `${WORKSPACE_ROUTES.continue}?next=${encodeURIComponent(next)}`;

/**
 * After sign-in, a website return leaves through `/auth/continue` so the browser gets a real
 * HTTP redirect off the workspace host. Workspace paths stay as they are.
 */
export function hrefAfterSignIn(destination: string): string {
  return isAllowedWebsiteReturn(destination) ? continueHref(destination) : destination;
}

export const emailHref = (route: string, email: string) => `${route}?email=${encodeURIComponent(email)}`;
