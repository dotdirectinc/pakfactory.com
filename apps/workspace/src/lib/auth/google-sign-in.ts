import "server-only";
import { createHash, randomBytes } from "node:crypto";
import { cookies, headers } from "next/headers";
import { safeNext, WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import { cognitoLogoutUrl, isCognitoLogout, readGoogleFlow, type GoogleFlow } from "./google-sign-in-core";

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
/** The return URL that belongs with `GOOGLE_NOTICE_COOKIE`. Cognito logout lands on `/login` exactly. */
export const GOOGLE_RETURN_COOKIE = "pfws_google_return";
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

type Pending = GoogleFlow;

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
  const logout = cognitoLogoutUrl(authorizeUrl, pending.redirectUri, WORKSPACE_ROUTES.login) ?? undefined;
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
  return readGoogleFlow(raw, returnedState);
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


/** Carries a failed sign-in's reason across Cognito's logout to /login (read once by proxy.ts). */
export async function noteGoogleFailure(reason: string, next?: string): Promise<void> {
  const store = await cookies();
  const notice = { ...options, path: WORKSPACE_ROUTES.login, maxAge: 120 };
  store.set(GOOGLE_NOTICE_COOKIE, reason, notice);
  const safe = next ? safeNext(next, "") : "";
  if (safe) store.set(GOOGLE_RETURN_COOKIE, safe, notice);
  else store.delete({ name: GOOGLE_RETURN_COOKIE, path: WORKSPACE_ROUTES.login });
}
