import { NextResponse, type NextRequest } from "next/server";
import { endWorkspaceSession } from "@/lib/auth/sign-out";
import { isAllowedWebsiteReturn, safeNext, WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * GET sign-out used by the website (ADR-030). Clears the parent-domain access cookies and
 * revokes the host-only refresh token, then returns to an allowed website URL when one is
 * given. Workspace UI keeps using the server action, which is not a GET.
 */
export async function GET(request: NextRequest) {
  const destination = await endWorkspaceSession();
  const next = safeNext(request.nextUrl.searchParams.get("next"), "");
  if (destination !== WORKSPACE_ROUTES.login) {
    return NextResponse.redirect(destination);
  }
  if (next && isAllowedWebsiteReturn(next)) {
    return NextResponse.redirect(next);
  }
  return NextResponse.redirect(new URL(WORKSPACE_ROUTES.login, request.url));
}
