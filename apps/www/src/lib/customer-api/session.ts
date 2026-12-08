import "server-only";
import { cookies } from "next/headers";
import type { CognitoTokens } from "./client";

/**
 * The signed-in customer's Cognito tokens, in HttpOnly cookies the browser cannot read.
 * Cookies can only be written in server actions and route handlers; pages only read them.
 */
const ACCESS = "pfw_access";
const REFRESH = "pfw_refresh";
const USERNAME = "pfw_username";
const EXPIRES = "pfw_expires_at";
/**
 * Not HttpOnly, and holds no token: it only tells the header's pre-paint script and
 * `useNavAccount` that a session may exist (see lib/auth/nav-session-flag.ts).
 */
export const SIGNED_IN_FLAG = "pfw_signed_in";
const NAMES = [ACCESS, REFRESH, USERNAME, EXPIRES, SIGNED_IN_FLAG];
const THIRTY_DAYS = 30 * 24 * 60 * 60;

const cookieOptions = (maxAge: number) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge,
});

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
  store.set(ACCESS, tokens.accessToken, cookieOptions(tokens.expiresIn));
  store.set(EXPIRES, String(Date.now() + tokens.expiresIn * 1000), cookieOptions(tokens.expiresIn));
  store.set(USERNAME, tokens.username, cookieOptions(THIRTY_DAYS));
  if (tokens.refreshToken) store.set(REFRESH, tokens.refreshToken, cookieOptions(THIRTY_DAYS));
  store.set(SIGNED_IN_FLAG, "1", { ...cookieOptions(THIRTY_DAYS), httpOnly: false });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  for (const name of NAMES) store.delete(name);
}
