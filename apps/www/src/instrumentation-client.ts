import { reportClientError } from "@/lib/observability/client-error"

// PLAT-139: unhandled browser errors and rejected promises (this app has no error pages).
window.addEventListener("error", (event) => reportClientError("unhandled", event.error))
window.addEventListener("unhandledrejection", (event) => reportClientError("rejection", event.reason))
