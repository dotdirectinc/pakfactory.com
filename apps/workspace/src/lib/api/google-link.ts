import "server-only";
import { accessToken } from "@/lib/auth/session";
import { ApiError, customerApi } from "@/lib/customer-api/client";

/**
 * Link one Google account to the signed-in buyer's password account (PLAT-132 / PLAT-133),
 * on Business Services `/api/v1/customer/account/google-link` (services #76, ADR-0016.5 A4 rev 1).
 *
 * The browser only visits Google and our callback (`/auth/google/link/callback`). Business
 * Services keeps the state, nonce and PKCE verifier, and checks Google's answer; the Workspace
 * passes `state` and `code` through and never sees a Google token, subject or email.
 */

export type GoogleLinkStatus = { linked: boolean; linkable: boolean };

/** The API's stable refusal reasons (`reason` in the body). */
export type GoogleLinkReason =
  | "REAUTHENTICATION_REQUIRED"
  | "LINK_FLOW_INVALID"
  | "GOOGLE_PROOF_REJECTED"
  | "EMAIL_MISMATCH"
  | "GOOGLE_ACCOUNT_IN_USE"
  | "ALREADY_LINKED"
  | "NOT_AVAILABLE"
  | "TOO_MANY_LINK_REQUESTS"
  | "UNAVAILABLE";

const PATH = "/customer/account/google-link";

/** `null` when the status cannot be read: the Settings section is then left out. */
export async function getGoogleLinkStatus(): Promise<GoogleLinkStatus | null> {
  try {
    return await customerApi<GoogleLinkStatus>("GET", PATH, { accessToken: await accessToken() });
  } catch (error) {
    if (error instanceof ApiError) return null;
    throw error;
  }
}

/** The Google URL to send the browser to. Needs a sign-in in the last 10 minutes. */
export async function startGoogleLink(): Promise<string> {
  const { authorizationUrl } = await customerApi<{ authorizationUrl: string; expiresAt: string }>(
    "POST",
    `${PATH}/start`,
    { accessToken: await accessToken() },
  );
  return authorizationUrl;
}

export async function completeGoogleLink(token: string, state: string, code: string): Promise<void> {
  await customerApi("POST", `${PATH}/complete`, { accessToken: token, body: { state, code } });
}

export async function unlinkGoogle(): Promise<void> {
  await customerApi("DELETE", PATH, { accessToken: await accessToken() });
}
