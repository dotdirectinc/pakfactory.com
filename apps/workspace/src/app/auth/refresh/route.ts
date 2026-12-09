import { NextResponse, type NextRequest } from "next/server";
import { customerApi, type CognitoTokens } from "@/lib/customer-api/client";
import { clearSession, readSession, saveTokens } from "@/lib/customer-api/session";
import { safeNext, WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Renews the session (Cognito needs the username with the refresh token), then returns to
 * `next`. Pages cannot write cookies, so an expired session is sent here.
 */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  const session = await readSession();
  if (session?.refreshToken && session.username) {
    try {
      const { tokens } = await customerApi<{ tokens: CognitoTokens }>("POST", "/customer/auth/refresh", {
        body: { refreshToken: session.refreshToken, username: session.username },
      });
      await saveTokens(tokens);
      return NextResponse.redirect(new URL(next, request.url));
    } catch {
      // Fall through: the session cannot be renewed.
    }
  }
  await clearSession();
  return NextResponse.redirect(
    new URL(`${WORKSPACE_ROUTES.login}?notice=expired&next=${encodeURIComponent(next)}`, request.url),
  );
}
