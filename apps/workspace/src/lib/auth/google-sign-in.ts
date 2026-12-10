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
const TEN_MINUTES = 10 * 60;

const options = {
  httpOnly: true,
  // Lax: the cookie must come back on Cognito's top-level GET redirect to the callback.
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: WORKSPACE_ROUTES.googleCallback,
  maxAge: TEN_MINUTES,
};

type Pending = { state: string; verifier: string; redirectUri: string; next: string };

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

/** New `state` and PKCE pair, stored for the callback. Returns what `google/start` needs. */
export async function beginGoogleSignIn(next: string | undefined) {
  const state = base64url(randomBytes(32));
  const verifier = base64url(randomBytes(48));
  const codeChallenge = base64url(createHash("sha256").update(verifier).digest());
  const redirectUri = await callbackUrl();
  const pending: Pending = { state, verifier, redirectUri, next: safeNext(next) };
  (await cookies()).set(COOKIE, JSON.stringify(pending), options);
  return { state, codeChallenge, redirectUri };
}

/**
 * Reads and always clears the stored flow (one attempt per start). Returns it only when the
 * returned `state` matches the stored one.
 */
export async function finishGoogleSignIn(returnedState: string | null): Promise<Pending | null> {
  const store = await cookies();
  const raw = store.get(COOKIE)?.value;
  store.delete({ name: COOKIE, path: options.path });
  if (!raw || !returnedState) return null;
  let pending: Pending;
  try {
    pending = JSON.parse(raw) as Pending;
  } catch {
    return null;
  }
  if (typeof pending.state !== "string" || typeof pending.verifier !== "string") return null;
  const expected = Buffer.from(pending.state);
  const actual = Buffer.from(returnedState);
  return expected.length === actual.length && timingSafeEqual(expected, actual) ? pending : null;
}
