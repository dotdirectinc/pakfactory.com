import { NextResponse, type NextRequest } from "next/server";
import { beginAccountLink } from "@/lib/auth/account-link";
import { LINK_ACCOUNT_NOTICE } from "@/lib/auth/account-link-core";
import { finishGoogleSignIn, noteGoogleFailure, rememberCognitoLogout } from "@/lib/auth/google-sign-in";
import { destinationAfterSignIn } from "@/lib/auth/return-next";
import { callbackFailure } from "@/lib/auth/google-sign-in-core";
import { ApiError, customerApi, type CognitoTokens } from "@/lib/customer-api/client";
import { pendingLinkFrom } from "@/lib/customer-api/errors";
import { saveTokens } from "@/lib/customer-api/session";
import { hrefAfterSignIn, loginGoogleHref, WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Cognito returns here after Google (PLAT-132 / PLAT-133). Check `state`, then have Business
 * Services exchange the code with the PKCE verifier and the same callback URL. The first Google
 * sign-in creates the PakFactory user; the Workspace then shows onboarding as for any new buyer.
 *
 * A failed sign-in also ends Cognito's own session (its hosted-UI cookie). Otherwise Cognito
 * reuses it on the next "Continue with Google" without going to Google, and when Business
 * Services has deleted that Cognito user (account_exists), every retry fails with invalid_grant
 * (seen on Dev 2026-12-10). Cognito's logout returns only to /login exactly, so the reason rides
 * in a short-lived cookie that proxy.ts turns back into `?google=<code>`.
 * When the email already has an account and the API offers a link (PLAT-331), the code is
 * emailed and the same notice path carries the buyer on to /link-account instead.
 * Code, state and tokens are never shown or logged.
 */
export async function GET(request: NextRequest) {
  const params = request.nextUrl.searchParams;
  const { pending, logout } = await finishGoogleSignIn(params.get("state"));

  const fail = async (reason: string) => {
    if (logout) {
      await noteGoogleFailure(reason, pending?.next);
      return NextResponse.redirect(logout);
    }
    return NextResponse.redirect(new URL(loginGoogleHref(reason, pending?.next), request.url));
  };

  // Cognito sends `error`, for example access_denied when the buyer cancels at Google.
  const error = params.get("error");
  if (error) {
    console.warn(
      JSON.stringify({ component: "workspace-auth", operation: "google-callback", error, description: params.get("error_description") }),
    );
  }
  const code = params.get("code");
  const reason = callbackFailure({ error, statePassed: pending !== null, code });
  if (reason || !pending || !code) return fail(reason ?? "oauth_failed");

  try {
    const { tokens } = await customerApi<{ tokens: CognitoTokens }>("POST", "/customer/auth/google/exchange", {
      body: { authorizationCode: code, codeVerifier: pending.verifier, redirectUri: pending.redirectUri },
    });
    await saveTokens(tokens);
  } catch (failure) {
    const reason = failure instanceof ApiError ? failure.code : "oauth_failed";
    const link = pendingLinkFrom(failure);
    if (!link?.linkable) return fail(reason);
    // An existing account with this email: offer to add Google to it once the emailed code is entered.
    try {
      await beginAccountLink({ linkToken: link.linkToken, method: "google", next: pending.next });
    } catch (startFailure) {
      return fail(startFailure instanceof ApiError ? startFailure.code : reason);
    }
    if (!logout) return NextResponse.redirect(new URL(WORKSPACE_ROUTES.linkAccount, request.url));
    return fail(LINK_ACCOUNT_NOTICE);
  }
  await rememberCognitoLogout(logout);
  return NextResponse.redirect(
    new URL(hrefAfterSignIn(await destinationAfterSignIn(pending.next)), request.url),
  );
}
