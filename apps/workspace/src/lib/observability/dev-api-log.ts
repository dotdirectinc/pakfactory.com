/**
 * Local-only: prints each Customer API response body to the dev terminal, because those calls run
 * on the server and never show in the browser Network tab. Set `WORKSPACE_DEBUG_API=1` in
 * `.env.local`. Never active outside development or on Vercel production.
 */

type Env = {
  NODE_ENV?: string;
  VERCEL_ENV?: string;
  WORKSPACE_DEBUG_API?: string;
};

/** Auth responses carry Cognito tokens; confirm and Google link flows carry codes. */
const REDACTED_KEYS = new Set(["accessToken", "idToken", "refreshToken", "token", "linkToken", "password", "secret", "code"]);
const REDACTED = "[REDACTED]";

export function isApiDebugEnabled(env: Env = process.env): boolean {
  return env.NODE_ENV === "development" && env.WORKSPACE_DEBUG_API === "1" && env.VERCEL_ENV !== "production";
}

export function redactApiBody(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(redactApiBody);
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, REDACTED_KEYS.has(key) ? REDACTED : redactApiBody(item)]),
    );
  }
  return value;
}

export function devLogApiResponse(method: string, path: string, status: number, body: unknown, env: Env = process.env): void {
  if (!isApiDebugEnabled(env)) return;
  console.log(`[api] ${method} ${path} -> ${status}\n${JSON.stringify(redactApiBody(body), null, 2)}`);
}
