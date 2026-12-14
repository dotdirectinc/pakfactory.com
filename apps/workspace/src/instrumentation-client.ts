import { reportClientError } from "@/lib/observability/client-error";

// PLAT-139: unhandled browser errors and rejected promises; app/error.tsx reports what it catches.
window.addEventListener("error", (event) => reportClientError("unhandled", event.error));
window.addEventListener("unhandledrejection", (event) => reportClientError("rejection", event.reason));
