import { NextResponse, type NextRequest } from "next/server";
import { renewSession } from "@/lib/auth/session";
import { readSession } from "@/lib/customer-api/session";
import { expiredHref, isAllowedWebsiteReturn, safeNext } from "@/lib/workspace/routes";

/**
 * Renews the session, then returns to `next`. Pages cannot write cookies, so an expired session is
 * sent here. If it cannot be renewed, the buyer signs in again; a temporary API failure keeps the
 * cookies, so the next visit can still renew.
 *
 * A website page-load refresh (ADR-030) that fails returns the buyer to that website URL as a
 * guest, instead of the workspace login page.
 */
export async function GET(request: NextRequest) {
  const raw = request.nextUrl.searchParams.get("next");
  const next = safeNext(raw);
  const token = await renewSession(await readSession()).catch(() => null);
  if (token) return NextResponse.redirect(new URL(next, request.url));
  if (isAllowedWebsiteReturn(next)) return NextResponse.redirect(next);
  return NextResponse.redirect(new URL(expiredHref(next), request.url));
}
