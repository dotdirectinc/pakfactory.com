/**
 * Cookie flags for the workspace session (ADR-030, PLAT-225).
 * Access and expiry (and the readable signed-in flag) take the parent domain from
 * `WORKSPACE_COOKIE_DOMAIN` so the website can read them. Refresh and username stay
 * host-only. Unset on localhost and `*.vercel.app`.
 */

export const ACCESS = "pfws_access";
export const REFRESH = "pfws_refresh";
export const USERNAME = "pfws_username";
export const EXPIRES = "pfws_expires_at";
/** Not HttpOnly, and holds no token: the website header's pre-paint flag. */
export const SIGNED_IN_FLAG = "pfws_signed_in";

export const SHARED_COOKIE_NAMES = [ACCESS, EXPIRES, SIGNED_IN_FLAG] as const;
export const HOST_COOKIE_NAMES = [REFRESH, USERNAME] as const;
export const SESSION_COOKIE_NAMES = [...SHARED_COOKIE_NAMES, ...HOST_COOKIE_NAMES] as const;

type CookieEnv = { readonly [key: string]: string | undefined };

export function cookieDomain(env: CookieEnv = process.env): string | undefined {
  const value = env.WORKSPACE_COOKIE_DOMAIN?.trim();
  return value || undefined;
}

export function sessionCookieBase(env: CookieEnv = process.env) {
  return {
    sameSite: "lax" as const,
    secure: env.NODE_ENV === "production",
    path: "/",
  };
}

export function sharedCookieOptions(maxAge: number, env: CookieEnv = process.env) {
  const domain = cookieDomain(env);
  return {
    ...sessionCookieBase(env),
    httpOnly: true,
    maxAge,
    ...(domain ? { domain } : {}),
  };
}

export function hostCookieOptions(maxAge: number, env: CookieEnv = process.env) {
  return {
    ...sessionCookieBase(env),
    httpOnly: true,
    maxAge,
  };
}

export function signedInFlagOptions(maxAge: number, env: CookieEnv = process.env) {
  const domain = cookieDomain(env);
  return {
    ...sessionCookieBase(env),
    httpOnly: false,
    maxAge,
    ...(domain ? { domain } : {}),
  };
}

/** Options that expire a cookie. Domain must match the Set-Cookie that wrote it. */
export function clearCookieOptions(
  name: string,
  env: CookieEnv = process.env,
): { path: string; domain?: string; maxAge: number } {
  const shared = (SHARED_COOKIE_NAMES as readonly string[]).includes(name);
  const domain = shared ? cookieDomain(env) : undefined;
  return { path: "/", maxAge: 0, ...(domain ? { domain } : {}) };
}

/** The cookie writes `clearSession` needs; anything with Next's `cookies().set` shape. */
export interface CookieWriter {
  set(name: string, value: string, options: Record<string, unknown>): unknown;
}

/**
 * Expires every session cookie, one write per name. Next's cookie store keeps a single
 * Set-Cookie per name, so a later host-only `delete(name)` would replace the parent-domain
 * expiry and leave the shared `pfws_*` cookies alive on `WORKSPACE_COOKIE_DOMAIN` (sign-out bug,
 * 2026-12-29). Never follow these writes with a `delete` of the same name.
 */
export function clearSessionCookies(store: CookieWriter, env: CookieEnv = process.env): void {
  const base = sessionCookieBase(env);
  for (const name of SESSION_COOKIE_NAMES) {
    store.set(name, "", { ...base, ...clearCookieOptions(name, env), httpOnly: name !== SIGNED_IN_FLAG });
  }
}
