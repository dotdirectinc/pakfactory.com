import "server-only";
import { headers } from "next/headers";
import { devLogApiResponse } from "@/lib/observability/dev-api-log";
import { logEvent } from "@/lib/observability/log";
import { REQUEST_ID_HEADER, isRequestId, newRequestId, routeTemplate } from "@/lib/observability/request-id";
import { ApiError, apiErrorFrom, pickClientIp } from "./errors";

export { ApiError } from "./errors";

/**
 * Server-side client for the platform Business API's Customer routes (`/api/v1/customer/*`).
 * Only server code imports this file: the browser never sees the API, a token or the secret.
 *
 * Every call carries the two headers the WAF in front of the Customer routes expects:
 * - `x-pakfactory-customer-server`: the shared server secret (server-only env var);
 * - `X-PakFactory-Client-IP`: the customer's browser address, the key of the per-IP limits.
 * It also sends `x-request-id` (PLAT-139): the ID the proxy gave this request (a new one on routes
 * outside the proxy matcher, such as `/auth/` and `/api/`), logged here and by Business Services,
 * with one JSON log line per call (route template, status, duration; never the URL query, headers,
 * secret, token, body or email).
 * Same client as apps/www (workspace branch); kept per app until a shared package is worth it.
 */

export interface CognitoTokens {
  accessToken: string;
  idToken: string;
  refreshToken?: string;
  expiresIn: number;
  tokenType: "Bearer";
  /** Cognito username, needed to refresh. */
  username: string;
}

export interface CustomerProfile {
  fullName: string;
  firstName: string | null;
  lastName: string | null;
  /** From the organization of the buyer's ACTIVE membership; null without one (ADR-0016.5 A5.6 rev 3). */
  companyName: string | null;
  /** Read-only, like companyName. */
  companyWebsite: string | null;
  phone: string | null;
  country: string | null;
  termsVersion: string;
  termsAcceptedAt: string;
}

export type CustomerStatus =
  | "REGISTRATION_INCOMPLETE"
  | "PROFILE_REQUIRED"
  | "ONBOARDING_PENDING"
  | "ACTIVE";

export interface CustomerPreferences {
  /** The organization whose "You're part of …" banner the buyer dismissed (PLAT-221). */
  companyLinkSeenOrganizationId: string | null;
}

export interface CustomerMe {
  status: CustomerStatus;
  user: { id: string; email: string | null } | null;
  profile: CustomerProfile | null;
  /** `city` is not returned yet (PLAT-222 known gap); the screens show it once it is. */
  organization: { id: string; name: string; city?: string | null } | null;
  /** Not returned yet (PLAT-307); until it is, the Workspace keeps these in cookies. */
  preferences?: CustomerPreferences;
  roles: { code: string; name: string }[];
  permissions: string[];
}

function baseUrl(): string {
  const configured = process.env.CUSTOMER_API_BASE_URL;
  if (!configured) throw new ApiError(503, "api_not_configured", "CUSTOMER_API_BASE_URL is not set.");
  return `${configured.replace(/\/$/, "")}/api/v1`;
}

/** The address of the browser that made this request (see `pickClientIp`). */
async function clientIp(): Promise<string> {
  const list = await headers();
  return pickClientIp(list.get("x-forwarded-for"), list.get("x-real-ip"));
}

/** The ID the proxy gave this request (else a new one), and Vercel's request ID. */
async function requestIds(): Promise<{ requestId: string; vercelId: string | null }> {
  try {
    const list = await headers();
    const id = list.get(REQUEST_ID_HEADER);
    return { requestId: isRequestId(id) ? id : newRequestId(), vercelId: list.get("x-vercel-id") };
  } catch {
    return { requestId: newRequestId(), vercelId: null };
  }
}

export async function customerApi<T>(
  method: "GET" | "POST" | "PUT" | "DELETE",
  path: string,
  options: { body?: unknown; accessToken?: string } = {},
): Promise<T> {
  const { requestId, vercelId } = await requestIds();
  const requestHeaders: Record<string, string> = {
    accept: "application/json",
    "X-PakFactory-Client-IP": await clientIp(),
    [REQUEST_ID_HEADER]: requestId,
  };
  const secret = process.env.CUSTOMER_SERVER_SECRET;
  if (secret) requestHeaders["x-pakfactory-customer-server"] = secret;
  if (options.body !== undefined) requestHeaders["content-type"] = "application/json";
  if (options.accessToken) requestHeaders.authorization = `Bearer ${options.accessToken}`;

  const call = { event: "customer-api-call", requestId, vercelId, method, route: `/api/v1${routeTemplate(path)}` };
  const started = Date.now();
  let response: Response;
  try {
    response = await fetch(`${baseUrl()}${path}`, {
      method,
      headers: requestHeaders,
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      cache: "no-store",
      signal: AbortSignal.timeout(15_000),
    });
  } catch (error) {
    if (error instanceof ApiError) throw error;
    const name = error instanceof Error ? error.name : "Error";
    logEvent("warn", { ...call, status: null, durationMs: Date.now() - started,
      outcome: name === "TimeoutError" ? "TIMEOUT" : "NO_ANSWER", error: name });
    throw new ApiError(503, "api_unreachable", "The PakFactory API is not reachable.");
  }
  const upstream = response.headers.get(REQUEST_ID_HEADER);
  logEvent(response.status >= 500 ? "error" : "info", { ...call, status: response.status, durationMs: Date.now() - started,
    upstreamRequestId: isRequestId(upstream) && upstream !== requestId ? upstream : undefined });
  if (response.status === 204) {
    devLogApiResponse(method, path, 204, null);
    return undefined as T;
  }
  const body = (await response.json().catch(() => undefined)) as Record<string, unknown> | undefined;
  devLogApiResponse(method, path, response.status, body);
  if (!response.ok) throw apiErrorFrom(response.status, body);
  return body as T;
}
