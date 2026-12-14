/**
 * One JSON object per line on stdout/stderr, which Vercel keeps as the function log (PLAT-139).
 *
 * Fields are primitives chosen by the caller, never request/response objects, headers, bodies, query
 * strings, tokens, codes or email addresses. Every line carries the same fixed fields as Business
 * Services: timestamp, level, service, environment, release.
 */
export type LogLevel = "info" | "warn" | "error";
export type LogValue = string | number | boolean | null | undefined;

export const SERVICE = "customer-workspace";

export function logLine(level: LogLevel, fields: Record<string, LogValue>, env: Record<string, string | undefined> = process.env): string {
  const fixed = {
    timestamp: new Date().toISOString(),
    level,
    service: SERVICE,
    environment: env.VERCEL_ENV ?? env.NODE_ENV ?? null,
    release: env.VERCEL_GIT_COMMIT_SHA?.slice(0, 12) ?? null,
  };
  const extra = Object.fromEntries(Object.entries(fields).filter(([key, value]) => value !== undefined && !(key in fixed)));
  return JSON.stringify({ ...fixed, ...extra });
}

export function logEvent(level: LogLevel, fields: Record<string, LogValue>): void {
  const line = logLine(level, fields);
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}
