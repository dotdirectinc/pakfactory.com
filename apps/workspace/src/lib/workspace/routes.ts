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

function isOnboardingPath(value: string): boolean {
  const path = value.split("?")[0] ?? value;
  return path === WORKSPACE_ROUTES.onboarding || path.startsWith(`${WORKSPACE_ROUTES.onboarding}/`);
}

/** The set-up form, optionally returning to `next` after save. */
export function onboardingHref(next?: string | null): string {
  if (!next || isOnboardingPath(next)) return WORKSPACE_ROUTES.onboarding;
  const safe = safeNext(next);
  if (safe === WORKSPACE_ROUTES.home) return WORKSPACE_ROUTES.onboarding;
  return `${WORKSPACE_ROUTES.onboarding}?next=${encodeURIComponent(safe)}`;
}

/**
 * A relative, single-slash path, or the fallback. Rejects open redirects: `//host` and `/\host`
 * (browsers treat a backslash like a slash), and control characters browsers strip before parsing.
 * Also rejects `/onboarding`, so a finished save never returns to the form.
 */
export function safeNext(value: string | null | undefined, fallback: string = WORKSPACE_ROUTES.home): string {
  if (!value) return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.includes("\\")) return fallback;
  // eslint-disable-next-line no-control-regex
  if (/[\u0000-\u001f\u007f]/.test(value)) return fallback;
  if (isOnboardingPath(value)) return fallback;
  return value;
}

export const loginHref = (next?: string) =>
  next ? `${WORKSPACE_ROUTES.login}?next=${encodeURIComponent(next)}` : WORKSPACE_ROUTES.login;

/** Sign-in with the "your session expired" notice, returning to `next`. */
export const expiredHref = (next: string) =>
  `${WORKSPACE_ROUTES.login}?notice=expired&next=${encodeURIComponent(next)}`;

export const refreshHref = (next: string) => `${WORKSPACE_ROUTES.refresh}?next=${encodeURIComponent(next)}`;

export const emailHref = (route: string, email: string) => `${route}?email=${encodeURIComponent(email)}`;
