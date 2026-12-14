import type { Instrumentation } from "next"
import { logEvent } from "@/lib/observability/log"
import { REQUEST_ID_HEADER, isRequestId, routeTemplate } from "@/lib/observability/request-id"

/**
 * One log line per server error (PLAT-139): the request ID from the proxy, the route, and Next's
 * error digest, which is also what the
 * browser report sends. Never the message or stack, which can carry data.
 */
export const onRequestError: Instrumentation.onRequestError = (error, request, context) => {
  const id = request.headers[REQUEST_ID_HEADER]
  const digest = (error as { digest?: unknown } | null)?.digest
  logEvent("error", {
    event: "server-error",
    requestId: isRequestId(id) ? id : null,
    method: request.method,
    route: routeTemplate(request.path),
    routePath: context.routePath,
    routeType: context.routeType,
    digest: typeof digest === "string" ? digest.slice(0, 64) : null,
    error: error instanceof Error ? error.name : "unknown",
  })
}
