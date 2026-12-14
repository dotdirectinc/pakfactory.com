/**
 * Request correlation (PLAT-139, E7-S1). The proxy gives every request one ID, forwards it to
 * the page/route/action as `x-request-id`, and returns it on the response. Every Business Services
 * call made while handling that request sends the same header, and Business Services logs it, so one
 * ID finds the request in the Customer Workspace (apps/workspace, Vercel) logs, the API Gateway access log and the service log.
 *
 * Contract with Business Services: header `x-request-id`, 8–128 characters of `A–Z a–z 0–9 . _ : -`.
 * Business Services uses it when valid (else API Gateway's own ID), logs both, and returns the ID it
 * used as `x-request-id`.
 */
export const REQUEST_ID_HEADER = "x-request-id";

const REQUEST_ID = /^[A-Za-z0-9._:-]{8,128}$/;

export function isRequestId(value: unknown): value is string {
  return typeof value === "string" && REQUEST_ID.test(value);
}

export function newRequestId(): string {
  return crypto.randomUUID();
}

/** IDs in paths (`usr_…` TypeIDs, UUIDs, numbers) become `{id}`; the query string is dropped. */
export function routeTemplate(urlOrPath: string): string {
  let path = urlOrPath;
  try {
    path = new URL(urlOrPath, "http://local").pathname;
  } catch {
    path = urlOrPath.split("?")[0] ?? "";
  }
  return path
    .split("/")
    .map((segment) =>
      /^[a-z]{1,63}_[0-9a-z]{26}$/.test(segment) ||
      /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(segment) ||
      /^\d+$/.test(segment)
        ? "{id}"
        : segment,
    )
    .join("/");
}
