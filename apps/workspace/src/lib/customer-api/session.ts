import "server-only";
import { cookies } from "next/headers";
import type { CognitoTokens } from "./client";
import {
  ACCESS,
  EXPIRES,
  HOST_COOKIE_NAMES,
  REFRESH,
  SESSION_COOKIE_NAMES,
  SIGNED_IN_FLAG,
  USERNAME,
  clearCookieOptions,
  hostCookieOptions,
  sessionCookieBase,
  sharedCookieOptions,
  signedInFlagOptions,
} from "./cookie-options";

/**
 * The signed-in customer's Cognito tokens, in HttpOnly cookies the browser cannot read.
 * Cookies can only be written in server actions and route handlers; pages only read them.
 * Names differ from www's (`pfw_*`) so the two apps never read each other's session on localhost.
 *
 * `pfws_access` and `pfws_expires_at` (and the readable `pfws_signed_in` flag) take
 * `WORKSPACE_COOKIE_DOMAIN` so the website can see them (ADR-030). Refresh and username stay
 * on the workspace host.
 */
const THIRTY_DAYS = 30 * 24 * 60 * 60;

export interface Session {
  accessToken: string | null;
  refreshToken: string | null;
  username: string | null;
  /** True when the access token is missing or expires within 30 seconds. */
  expired: boolean;
}

export async function readSession(): Promise<Session | null> {
  const store = await cookies();
  const accessToken = store.get(ACCESS)?.value ?? null;
  const refreshToken = store.get(REFRESH)?.value ?? null;
  if (!accessToken && !refreshToken) return null;
  const expiresAt = Number(store.get(EXPIRES)?.value) || 0;
  return {
    accessToken,
    refreshToken,
    username: store.get(USERNAME)?.value ?? null,
    expired: !accessToken || expiresAt <= Date.now() + 30_000,
  };
}

/** Saves tokens from sign-in, confirm, reset or refresh. A refresh keeps the existing refresh token. */
export async function saveTokens(tokens: CognitoTokens): Promise<void> {
  const store = await cookies();
  store.set(ACCESS, tokens.accessToken, sharedCookieOptions(tokens.expiresIn));
  store.set(EXPIRES, String(Date.now() + tokens.expiresIn * 1000), sharedCookieOptions(tokens.expiresIn));
  store.set(SIGNED_IN_FLAG, "1", signedInFlagOptions(THIRTY_DAYS));
  store.set(USERNAME, tokens.username, hostCookieOptions(THIRTY_DAYS));
  if (tokens.refreshToken) store.set(REFRESH, tokens.refreshToken, hostCookieOptions(THIRTY_DAYS));
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  const base = sessionCookieBase();
  for (const name of SESSION_COOKIE_NAMES) {
    store.set(name, "", {
      ...clearCookieOptions(name),
      ...base,
      httpOnly: name !== SIGNED_IN_FLAG,
    });
  }
  // A previous host-only access cookie (before the parent domain was set) must not linger.
  for (const name of [ACCESS, EXPIRES, SIGNED_IN_FLAG, ...HOST_COOKIE_NAMES]) {
    store.delete(name);
  }
}
