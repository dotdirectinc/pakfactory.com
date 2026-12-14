import { NextResponse, type NextRequest } from "next/server";
import { parseClientErrorReport, sameOrigin } from "@/lib/observability/client-error";
import { logEvent } from "@/lib/observability/log";
import { REQUEST_ID_HEADER, isRequestId, newRequestId, routeTemplate } from "@/lib/observability/request-id";

const MAX_BYTES = 2048;

/**
 * Browser error reports (PLAT-139). `/api/` is outside the proxy matcher, so this route needs no
 * session and anyone can reach it: same-origin only, at most 2 KB, and only the validated fields are
 * logged (route template, kind, error type, digest). The line gets its own request ID.
 */
export async function POST(request: NextRequest) {
  if (!sameOrigin(request.headers.get("origin"), request.headers.get("host"))) return new NextResponse(null, { status: 403 });
  const text = await request.text().catch(() => "");
  if (text.length > MAX_BYTES) return new NextResponse(null, { status: 413 });
  let value: unknown = null;
  try {
    value = JSON.parse(text);
  } catch {
    // Not JSON: rejected below as not a report.
  }
  const report = parseClientErrorReport(value);
  if (!report) return new NextResponse(null, { status: 400 });
  const id = request.headers.get(REQUEST_ID_HEADER);
  logEvent("warn", {
    event: "client-error",
    requestId: isRequestId(id) ? id : newRequestId(),
    kind: report.kind,
    route: routeTemplate(report.route),
    error: report.name,
    digest: report.digest,
  });
  return new NextResponse(null, { status: 204 });
}
