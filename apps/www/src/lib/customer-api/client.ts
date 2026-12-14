import "server-only";
import { headers } from "next/headers";
import { logEvent } from "@/lib/observability/log";
import { REQUEST_ID_HEADER, isRequestId, newRequestId, routeTemplate } from "@/lib/observability/request-id";

/**
 * Server-side client for the platform Business API's Customer routes (`/api/v1/customer/*`).
 * Only server code imports this file: the browser never sees the API, a token or the secret.
 *
 * Every call carries the two headers the WAF in front of the Customer routes expects:
 * - `x-pakfactory-customer-server`: the shared server secret (server-only env var);
 * - `X-PakFactory-Client-IP`: the customer's browser address, the key of the per-IP limits.
 * It also sends `x-request-id` (PLAT-139): the ID the proxy gave this request, logged here and by
 * Business Services, with one JSON log line per call (route template, status, duration; never the
 * URL query, headers, secret, token, body or email).
 * Reference: services apps/front-end-examples/customer-workspace-example/lib/api.ts.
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
  companyName: string;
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

export interface CustomerMe {
  status: CustomerStatus;
  user: { id: string; email: string | null } | null;
  profile: CustomerProfile | null;
  organization: { id: string; name: string } | null;
  roles: { code: string; name: string }[];
  permissions: string[];
}

/** An API failure. `code` is the API's stable value (`invalid_credentials`, `code_invalid`, …). */
export class ApiError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
  ) {
    super(message);
  }
}

function baseUrl(): string {
  const configured = process.env.CUSTOMER_API_BASE_URL;
  if (!configured) throw new ApiError(503, "api_not_configured", "CUSTOMER_API_BASE_URL is not set.");
  return `${configured.replace(/\/$/, "")}/api/v1`;
}

const IPV4 = /^(\d{1,3})(\.\d{1,3}){3}$/;
const IPV6 = /^[0-9a-f:]+$/i;

/**
 * The address of the browser that made this request. On Vercel the first `x-forwarded-for`
 * entry is the client (Vercel sets it at its edge); otherwise `x-real-ip`. Never read from
 * anything the browser controls. The loopback fallback only applies to local development.
 */
async function clientIp(): Promise<string> {
  const list = await headers();
  const candidate = list.get("x-forwarded-for")?.split(",")[0]?.trim() || list.get("x-real-ip")?.trim() || "";
  const plain = candidate.replace(/^::ffff:/, "");
  if (IPV4.test(plain) || (plain.includes(":") && IPV6.test(plain))) return plain;
  return "127.0.0.1";
}

/** The ID the proxy gave this request (or a new one outside a request), and Vercel's request ID. */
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
  method: "GET" | "POST" | "PUT",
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
    logEvent("warn", { ...call, status: null, durationMs: Date.now() - started,
      outcome: (error as Error)?.name === "TimeoutError" ? "TIMEOUT" : "NO_ANSWER", error: (error as Error)?.name ?? "Error" });
    throw new ApiError(503, "api_unreachable", "The PakFactory API is not reachable.");
  }
  const upstream = response.headers.get(REQUEST_ID_HEADER);
  logEvent(response.status >= 500 ? "error" : "info", { ...call, status: response.status, durationMs: Date.now() - started,
    upstreamRequestId: isRequestId(upstream) && upstream !== requestId ? upstream : undefined });
  if (response.status === 204) return undefined as T;
  const body = (await response.json().catch(() => undefined)) as Record<string, unknown> | undefined;
  if (!response.ok) {
    const code =
      typeof body?.code === "string" ? body.code
      : typeof body?.reason === "string" ? body.reason
      : typeof body?.error === "string" ? body.error
      : `http_${response.status}`;
    const message = typeof body?.message === "string" ? body.message : `Request failed (${response.status}).`;
    throw new ApiError(response.status, code, message);
  }
  return body as T;
}
