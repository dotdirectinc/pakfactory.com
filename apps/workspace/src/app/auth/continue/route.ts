import { NextResponse, type NextRequest } from "next/server";
import { destinationAfterSignIn } from "@/lib/auth/return-next";
import { hasLiveSession } from "@/lib/auth/session";
import { isAllowedWebsiteReturn, loginHref, safeNext } from "@/lib/workspace/routes";

/**
 * Hard redirect after sign-in (ADR-030). Pages and server actions use Next `redirect()`,
 * which does not reliably leave this host for an allowed website URL. This route issues
 * a real 307, matching `/auth/refresh` and `/auth/sign-out`.
 */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (!(await hasLiveSession())) {
    return NextResponse.redirect(new URL(loginHref(next), request.url));
  }
  const destination = await destinationAfterSignIn(next);
  if (isAllowedWebsiteReturn(destination)) return NextResponse.redirect(destination);
  return NextResponse.redirect(new URL(destination, request.url));
}
