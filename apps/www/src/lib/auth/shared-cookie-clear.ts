/** Workspace cookies the website can read on the parent domain (ADR-030). */
export const WORKSPACE_ACCESS = "pfws_access";
export const WORKSPACE_EXPIRES = "pfws_expires_at";
export const WORKSPACE_SIGNED_IN_FLAG = "pfws_signed_in";
export const SHARED_WORKSPACE_COOKIES = [WORKSPACE_ACCESS, WORKSPACE_EXPIRES, WORKSPACE_SIGNED_IN_FLAG] as const;

type CookieEnv = { readonly [key: string]: string | undefined };

/** Anything with Next's `cookies().set` shape. */
export interface CookieWriter {
  set(name: string, value: string, options: Record<string, unknown>): unknown;
}

export function workspaceCookieDomain(env: CookieEnv = process.env): string | undefined {
  const value = env.WORKSPACE_COOKIE_DOMAIN?.trim();
  return value || undefined;
}

/**
 * Expires the shared workspace cookies, one write per name, on `WORKSPACE_COOKIE_DOMAIN` when set.
 * Next's cookie store keeps a single Set-Cookie per name, so a later host-only `delete(name)`
 * would replace the parent-domain expiry and leave the buyer signed in (sign-out bug, 2026-12-29).
 * Never follow these writes with a `delete` of the same name.
 */
export function clearSharedWorkspaceCookieWrites(store: CookieWriter, env: CookieEnv = process.env): void {
  const domain = workspaceCookieDomain(env);
  for (const name of SHARED_WORKSPACE_COOKIES) {
    store.set(name, "", {
      path: "/",
      maxAge: 0,
      sameSite: "lax",
      secure: env.NODE_ENV === "production",
      httpOnly: name !== WORKSPACE_SIGNED_IN_FLAG,
      ...(domain ? { domain } : {}),
    });
  }
}
