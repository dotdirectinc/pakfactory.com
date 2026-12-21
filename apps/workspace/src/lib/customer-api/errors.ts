/**
 * Pure pieces of the Customer API client, kept apart from `client.ts` (server-only) so they can
 * be unit tested without a Next request.
 */

/** An API failure. `code` is the API's stable value (`invalid_credentials`, `code_invalid`, …). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    /** The response body, for fields some refusals carry (e.g. `linkToken` with `account_exists`). */
    readonly details?: Record<string, unknown>,
  ) {
    super(message);
  }
}

/** The ApiError for a non-2xx response: the body's `code`, `reason` or `error`, else `http_<status>`. */
export function apiErrorFrom(status: number, body: Record<string, unknown> | undefined): ApiError {
  const code =
    typeof body?.code === "string" ? body.code
    : typeof body?.reason === "string" ? body.reason
    : typeof body?.error === "string" ? body.error
    : `http_${status}`;
  const message = typeof body?.message === "string" ? body.message : `Request failed (${status}).`;
  return new ApiError(status, code, message, body);
}

/** An existing account the buyer may add their new sign-in method to (PLAT-331). */
export type PendingLink = { linkToken: string; linkable: boolean };

/**
 * The pending link on an `account_exists` refusal, or null when there is none (including before
 * PLAT-331 ships, so callers keep today's message). `linkable` is false when the existing account
 * already has that sign-in method; it defaults to true when the API leaves it out.
 */
export function pendingLinkFrom(error: unknown): PendingLink | null {
  if (!(error instanceof ApiError) || error.code !== "account_exists") return null;
  const token = error.details?.linkToken;
  if (typeof token !== "string" || !/^[A-Za-z0-9._~-]{16,2048}$/.test(token)) return null;
  return { linkToken: token, linkable: error.details?.linkable !== false };
}

/** True when the refresh token itself is refused. A timeout, 429 or 5xx is temporary: keep the session. */
export function isRefreshRejected(error: unknown): boolean {
  return error instanceof ApiError && (error.code === "refresh_invalid" || error.status === 400 || error.status === 401);
}

const IPV4 = /^(\d{1,3})(\.\d{1,3}){3}$/;
const IPV6 = /^[0-9a-f:]+$/i;

/**
 * The browser's address from the request headers (PLAT-133 section D): the first
 * `x-forwarded-for` entry, otherwise `x-real-ip`; exactly one plain IPv4 or IPv6 address.
 * Anything else falls back to loopback, which only happens in local development.
 */
export function pickClientIp(forwardedFor: string | null, realIp: string | null): string {
  const candidate = forwardedFor?.split(",")[0]?.trim() || realIp?.trim() || "";
  const plain = candidate.replace(/^::ffff:/, "");
  if (IPV4.test(plain) || (plain.includes(":") && IPV6.test(plain))) return plain;
  return "127.0.0.1";
}
