/** Typed route registry for @pakfactory/workspace. */
export const WORKSPACE_ROUTES = {
  home: "/",
  requests: "/requests",
  settings: "/settings",
  settingsProfile: "/settings/profile",
  health: "/health",
  login: "/login",
  signUp: "/sign-up",
  verify: "/verify",
  forgotPassword: "/forgot-password",
  resetPassword: "/reset-password",
  refresh: "/auth/refresh",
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

/**
 * A relative, single-slash path, or the fallback. Rejects open redirects: `//host` and `/\host`
 * (browsers treat a backslash like a slash), and control characters browsers strip before parsing.
 */
export function safeNext(value: string | null | undefined, fallback: string = WORKSPACE_ROUTES.home): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  // eslint-disable-next-line no-control-regex
  return /[\u0000-\u001f\u007f]/.test(value) ? fallback : value;
}

export const loginHref = (next?: string) =>
  next ? `${WORKSPACE_ROUTES.login}?next=${encodeURIComponent(next)}` : WORKSPACE_ROUTES.login;

/** Sign-in with the "your session expired" notice, returning to `next`. */
export const expiredHref = (next: string) =>
  `${WORKSPACE_ROUTES.login}?notice=expired&next=${encodeURIComponent(next)}`;

export const refreshHref = (next: string) => `${WORKSPACE_ROUTES.refresh}?next=${encodeURIComponent(next)}`;

export const emailHref = (route: string, email: string) => `${route}?email=${encodeURIComponent(email)}`;
