/**
 * Browser error reports (PLAT-139). Only what is needed to find the failure: where (route template),
 * what kind, the error type, and Next's digest for server-rendered errors (the same digest is in the
 * server's `server-error` line, which carries the request ID). Never the message, stack, URL query,
 * tokens or anything the person typed.
 */
export const CLIENT_ERROR_PATH = "/api/client-errors"

export const CLIENT_ERROR_KINDS = ["boundary", "global", "unhandled", "rejection"] as const
export type ClientErrorKind = (typeof CLIENT_ERROR_KINDS)[number]

export type ClientErrorReport = { kind: ClientErrorKind; route: string; name: string; digest: string | null }

const NAME = /^[A-Za-z][A-Za-z0-9_]{0,63}$/
const DIGEST = /^[A-Za-z0-9_-]{1,64}$/

/** The report came from a page of this site (sendBeacon and fetch both send `Origin` on POST). */
export function sameOrigin(origin: string | null, host: string | null): boolean {
  if (!origin || !host) return false
  try {
    return new URL(origin).host === host
  } catch {
    return false
  }
}

/** A report from untrusted input, or null when it is not one. */
export function parseClientErrorReport(value: unknown): ClientErrorReport | null {
  if (!value || typeof value !== "object") return null
  const { kind, route, name, digest } = value as Record<string, unknown>
  if (!CLIENT_ERROR_KINDS.includes(kind as ClientErrorKind)) return null
  if (typeof route !== "string" || !route.startsWith("/") || route.length > 200) return null
  return {
    kind: kind as ClientErrorKind,
    route,
    name: typeof name === "string" && NAME.test(name) ? name : "unknown",
    digest: typeof digest === "string" && DIGEST.test(digest) ? digest : null,
  }
}

/** Sends one report without waiting; any failure is ignored. Browser only. */
export function reportClientError(kind: ClientErrorKind, error: unknown): void {
  try {
    if (typeof window === "undefined" || typeof navigator === "undefined") return
    const digest = (error as { digest?: unknown } | null)?.digest
    const body = JSON.stringify({
      kind,
      route: window.location.pathname,
      name: error instanceof Error ? error.name : "unknown",
      digest: typeof digest === "string" ? digest : null,
    })
    const blob = new Blob([body], { type: "application/json" })
    if (!navigator.sendBeacon?.(CLIENT_ERROR_PATH, blob)) {
      void fetch(CLIENT_ERROR_PATH, { method: "POST", body, headers: { "Content-Type": "application/json" }, keepalive: true }).catch(() => {})
    }
  } catch {
    // Reporting must never throw into the page.
  }
}
