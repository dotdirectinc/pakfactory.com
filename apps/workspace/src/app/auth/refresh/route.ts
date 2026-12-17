import { NextResponse, type NextRequest } from "next/server";
import { renewSession } from "@/lib/auth/session";
import { readSession } from "@/lib/customer-api/session";
import { expiredHref, safeNext } from "@/lib/workspace/routes";

/**
 * Renews the session, then returns to `next`. Pages cannot write cookies, so an expired session is
 * sent here. If it cannot be renewed, the buyer signs in again; a temporary API failure keeps the
 * cookies, so the next visit can still renew.
 */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const token = await renewSession(await readSession()).catch(() => null);
  return NextResponse.redirect(new URL(token ? next : expiredHref(next), request.url));
}
