import { NextResponse, type NextRequest } from "next/server";
import { finishGoogleSignIn } from "@/lib/auth/google-sign-in";
import { ApiError, customerApi, type CognitoTokens } from "@/lib/customer-api/client";
import { saveTokens } from "@/lib/customer-api/session";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Cognito returns here after Google (PLAT-132 / PLAT-133). Check `state`, then have Business
 * Services exchange the code with the PKCE verifier and the same callback URL. The first Google
 * sign-in creates the PakFactory user; the Workspace then shows onboarding as for any new buyer.
 * Failures go back to sign-in as a stable code only; code, state and tokens are never shown.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const back = (reason: string) =>
    NextResponse.redirect(new URL(`${WORKSPACE_ROUTES.login}?google=${encodeURIComponent(reason)}`, request.url));

  const pending = await finishGoogleSignIn(params.get("state"));
  // Cognito sends `error`, for example access_denied when the buyer cancels at Google.
  if (params.get("error")) return back(params.get("error") === "access_denied" ? "cancelled" : "oauth_failed");
  if (!pending) return back("state_mismatch");
  const code = params.get("code");
  if (!code) return back("oauth_failed");

  try {
    const { tokens } = await customerApi<{ tokens: CognitoTokens }>("POST", "/customer/auth/google/exchange", {
      body: { authorizationCode: code, codeVerifier: pending.verifier, redirectUri: pending.redirectUri },
    });
    await saveTokens(tokens);
  } catch (error) {
    return back(error instanceof ApiError ? error.code : "oauth_failed");
  }
  return NextResponse.redirect(new URL(pending.next, request.url));
}
