import { safeNext } from "@/lib/workspace/routes";

/**
 * Pure parts of self-serve account linking (PLAT-332, API in PLAT-331), kept free of
 * `server-only` and `next/headers` so they can be unit tested. Cookie handling lives in
 * `account-link.ts`.
 */

/** The sign-in method the buyer just proved and wants to add to the existing account. */
export type AccountLinkMethod = "google" | "password";

/** The pending link kept between `account_exists` and `/link-account`. `email` is "" when unknown. */
export type AccountLink = { linkToken: string; email: string; method: AccountLinkMethod; next: string };

/**
 * The Google notice value that sends the buyer on to `/link-account` instead of showing
 * `?google=<code>`, when Cognito's logout returns to /login first.
 */
export const LINK_ACCOUNT_NOTICE = "link_account";

const METHODS: readonly AccountLinkMethod[] = ["google", "password"];

/** Reads the stored link, or null when it is missing or not the shape `account-link.ts` writes. */
export function readAccountLink(raw: string | undefined): AccountLink | null {
  if (!raw) return null;
  let stored: Partial<AccountLink>;
  try {
    stored = JSON.parse(raw) as Partial<AccountLink>;
  } catch {
    return null;
  }
  if (!stored || typeof stored !== "object") return null;
  const { linkToken, email, method, next } = stored;
  if (typeof linkToken !== "string" || !linkToken) return null;
  if (!method || !METHODS.includes(method)) return null;
  return {
    linkToken,
    email: typeof email === "string" && email.includes("@") ? email : "",
    method,
    next: safeNext(typeof next === "string" ? next : undefined),
  };
}
