import { NextResponse, type NextRequest } from "next/server";
import { completeGoogleLink } from "@/lib/api/google-link";
import { ApiError } from "@/lib/customer-api/client";
import { clearSession, readSession } from "@/lib/customer-api/session";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Google returns here after the buyer chose an account in Settings → Link Google
 * (`?state=…&code=…`, or `?error=access_denied` when they cancelled). Business Services checks
 * `state` against the flow it started and verifies Google's answer; this route only passes
 * `state` and `code` on with the buyer's access token, then returns to Settings with the result.
 * Must match the Customer Google link redirect URI configured in Business Services for this env.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const back = (result: string) =>
    NextResponse.redirect(
      new URL(`${WORKSPACE_ROUTES.settingsProfile}?google=${encodeURIComponent(result)}`, request.url),
    );

  if (params.get("error")) return back(params.get("error") === "access_denied" ? "cancelled" : "GOOGLE_PROOF_REJECTED");
  const state = params.get("state");
  const code = params.get("code");
  if (!state || !code) return back("LINK_FLOW_INVALID");

  const session = await readSession();
  if (!session?.accessToken || session.expired) {
    // The link flow is tied to the signed-in buyer; without a live session it cannot finish.
    await clearSession();
    return NextResponse.redirect(
      new URL(
        `${WORKSPACE_ROUTES.login}?notice=reauth_google&next=${encodeURIComponent(WORKSPACE_ROUTES.settingsProfile)}`,
        request.url,
      ),
    );
  }

  try {
    await completeGoogleLink(session.accessToken, state, code);
  } catch (error) {
    if (error instanceof ApiError) return back(error.code);
    throw error;
  }
  return back("linked");
}
