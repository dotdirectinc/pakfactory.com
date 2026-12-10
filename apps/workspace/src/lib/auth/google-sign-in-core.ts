import { timingSafeEqual } from "node:crypto";

/**
 * Pure parts of "Continue with Google" (PLAT-132 / PLAT-133), kept free of `server-only` and
 * `next/headers` so they can be unit tested. Cookie handling lives in `google-sign-in.ts`.
 */

/** The flow stored between the start action and `/auth/callback`. */
export type GoogleFlow = { state: string; verifier: string; redirectUri: string; next: string; logout?: string };

/**
 * Cognito's logout URL, built from the authorize URL Business Services returned (it carries the
 * Customer pool's domain and client id, so the Workspace needs no Cognito settings of its own).
 * logout_uri is this app's /login, which must be on the client's sign-out URL list exactly.
 * Returns null for any other URL shape; the Workspace then skips Cognito's logout.
 */
export function cognitoLogoutUrl(authorizeUrl: string, redirectUri: string, loginPath = "/login"): string | null {
  try {
    const authorize = new URL(authorizeUrl);
    const clientId = authorize.searchParams.get("client_id");
    if (authorize.protocol !== "https:" || !authorize.pathname.endsWith("/oauth2/authorize") || !clientId) return null;
    const logout = new URL("/logout", authorize.origin);
    logout.searchParams.set("client_id", clientId);
    logout.searchParams.set("logout_uri", new URL(loginPath, redirectUri).toString());
    return logout.toString();
  } catch {
    return null;
  }
}

/** Only ever redirect to a URL shaped like one `cognitoLogoutUrl` built. */
export function isCognitoLogout(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.pathname === "/logout" && url.searchParams.has("client_id");
  } catch {
    return false;
  }
}

/**
 * Reads the stored flow. `pending` only when `returnedState` matches (constant time); `logout`
 * whenever a well-formed flow was stored, so a failed sign-in can still end Cognito's session.
 */
export function readGoogleFlow(
  raw: string | undefined,
  returnedState: string | null,
): { pending: GoogleFlow | null; logout: string | null } {
  if (!raw) return { pending: null, logout: null };
  let stored: GoogleFlow;
  try {
    stored = JSON.parse(raw) as GoogleFlow;
  } catch {
    return { pending: null, logout: null };
  }
  if (!stored || typeof stored !== "object") return { pending: null, logout: null };
  const logout = typeof stored.logout === "string" && isCognitoLogout(stored.logout) ? stored.logout : null;
  if (!returnedState || typeof stored.state !== "string" || typeof stored.verifier !== "string") {
    return { pending: null, logout };
  }
  const expected = Buffer.from(stored.state);
  const actual = Buffer.from(returnedState);
  const matches = expected.length === actual.length && timingSafeEqual(expected, actual);
  return { pending: matches ? stored : null, logout };
}

/**
 * Why a callback cannot be exchanged, or null when it can. Order matters: Cognito's `error`
 * first (access_denied = the buyer cancelled at Google), then the state check, then the code.
 */
export function callbackFailure(input: { error: string | null; statePassed: boolean; code: string | null }): string | null {
  if (input.error) return input.error === "access_denied" ? "cancelled" : "oauth_failed";
  if (!input.statePassed) return "state_mismatch";
  if (!input.code) return "oauth_failed";
  return null;
}

/** The `?google=` value for a notice cookie, or null when it is not a plain code. */
export function noticeCode(value: string | undefined): string | null {
  return value && /^[A-Za-z0-9_]{1,64}$/.test(value) ? value : null;
}
