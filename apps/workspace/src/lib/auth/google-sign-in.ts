import "server-only";
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { cookies, headers } from "next/headers";
import { safeNext, WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * "Continue with Google" (PLAT-132 / PLAT-133), as in the services reference app
 * (`apps/front-end-examples/customer-workspace-example/lib/google.ts`). This server creates the
 * OAuth `state` and the PKCE verifier and keeps them, with the callback URL and where to go
 * next, in short-lived HttpOnly cookies scoped to the callback. Business Services builds the
 * Cognito authorize URL and exchanges the code; the browser never sees the verifier or a token
 * endpoint.
 */

const COOKIE = "pfws_google_signin";
/** Cognito logout URL, kept while a Google session lasts so sign-out also ends Cognito's own session. */
const LOGOUT_COOKIE = "pfws_cognito_logout";
/** A failed Google sign-in's reason, carried across Cognito's logout (its logout_uri must be /login exactly). */
export const GOOGLE_NOTICE_COOKIE = "pfws_google_notice";
const TEN_MINUTES = 10 * 60;
const THIRTY_DAYS = 30 * 24 * 60 * 60;

const options = {
  httpOnly: true,
  // Lax: the cookie must come back on Cognito's top-level GET redirect to the callback.
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: WORKSPACE_ROUTES.googleCallback,
  maxAge: TEN_MINUTES,
};

type Pending = { state: string; verifier: string; redirectUri: string; next: string; logout?: string };

const base64url = (bytes: Buffer) => bytes.toString("base64url");

/**
 * The callback URL Cognito sends the buyer back to. It must be on the Customer client's
 * callback list exactly (Dev: https://pakfactory-com-workspace.vercel.app/auth/callback), so a
 * fixed `CUSTOMER_APP_ORIGIN` wins; otherwise the origin this request came in on.
 */
async function callbackUrl(): Promise<string> {
  const fixed = process.env.CUSTOMER_APP_ORIGIN?.trim().replace(/\/$/, "");
  if (fixed) return `${fixed}${WORKSPACE_ROUTES.googleCallback}`;
  const list = await headers();
  const host = list.get("x-forwarded-host") ?? list.get("host") ?? "localhost:3005";
  const proto = list.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}${WORKSPACE_ROUTES.googleCallback}`;
}

/**
 * Cognito's logout URL, built from the authorize URL Business Services returned (it carries the
 * Customer pool's domain and client id, so the Workspace needs no Cognito settings of its own).
 * logout_uri is this app's /login, which must be on the client's sign-out URL list exactly.
 * Returns null for any other URL shape; the Workspace then skips Cognito's logout, as before.
 */
export function cognitoLogoutUrl(authorizeUrl: string, redirectUri: string): string | null {
  try {
    const authorize = new URL(authorizeUrl);
    const clientId = authorize.searchParams.get("client_id");
    if (authorize.protocol !== "https:" || !authorize.pathname.endsWith("/oauth2/authorize") || !clientId) return null;
    const logout = new URL("/logout", authorize.origin);
    logout.searchParams.set("client_id", clientId);
    logout.searchParams.set("logout_uri", new URL(WORKSPACE_ROUTES.login, redirectUri).toString());
    return logout.toString();
  } catch {
    return null;
  }
}

/** New `state` and PKCE pair for `google/start`. Nothing is stored until `saveGoogleSignIn`. */
export async function prepareGoogleSignIn(next: string | undefined) {
  const state = base64url(randomBytes(32));
  const verifier = base64url(randomBytes(48));
  const codeChallenge = base64url(createHash("sha256").update(verifier).digest());
  const pending: Pending = { state, verifier, redirectUri: await callbackUrl(), next: safeNext(next) };
  return { pending, codeChallenge };
}

/** Stores the flow for the callback, with the Cognito logout URL taken from the authorize URL. */
export async function saveGoogleSignIn(pending: Pending, authorizeUrl: string): Promise<void> {
  const logout = cognitoLogoutUrl(authorizeUrl, pending.redirectUri) ?? undefined;
  (await cookies()).set(COOKIE, JSON.stringify({ ...pending, logout }), options);
}

/**
 * Reads and always clears the stored flow (one attempt per start). `pending` is returned only
 * when the returned `state` matches; `logout` is returned whenever a flow was stored, so even a
 * failed sign-in can end the Cognito session it may have left behind.
 */
export async function finishGoogleSignIn(
  returnedState: string | null,
): Promise<{ pending: Pending | null; logout: string | null }> {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  store.delete({ name: COOKIE, path: options.path });
  if (!raw) return { pending: null, logout: null };
  let stored: Pending;
  try {
    stored = JSON.parse(raw) as Pending;
  } catch {
    return { pending: null, logout: null };
  }
  const logout = typeof stored.logout === "string" ? stored.logout : null;
  if (!returnedState || typeof stored.state !== "string" || typeof stored.verifier !== "string") {
    return { pending: null, logout };
  }
  const expected = Buffer.from(stored.state);
  const actual = Buffer.from(returnedState);
  const matches = expected.length === actual.length && timingSafeEqual(expected, actual);
  return { pending: matches ? stored : null, logout };
}

/** After a Google sign-in: remember the Cognito logout URL for sign-out. */
export async function rememberCognitoLogout(logout: string | null): Promise<void> {
  const store = await cookies();
  if (logout) store.set(LOGOUT_COOKIE, logout, { ...options, path: "/", maxAge: THIRTY_DAYS });
  else store.delete(LOGOUT_COOKIE);
}

/** Reads and clears the remembered Cognito logout URL (sign-out). */
export async function takeCognitoLogout(): Promise<string | null> {
  const store = await cookies();
  const logout = store.get(LOGOUT_COOKIE)?.value ?? null;
  store.delete(LOGOUT_COOKIE);
  return logout && isCognitoLogout(logout) ? logout : null;
}

/** Only ever redirect to a URL shaped like one `cognitoLogoutUrl` built. */
function isCognitoLogout(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "https:" && url.pathname === "/logout" && url.searchParams.has("client_id");
  } catch {
    return false;
  }
}

/** Carries a failed sign-in's reason across Cognito's logout to /login (read once by proxy.ts). */
export async function noteGoogleFailure(reason: string): Promise<void> {
  (await cookies()).set(GOOGLE_NOTICE_COOKIE, reason, { ...options, path: WORKSPACE_ROUTES.login, maxAge: 120 });
}
