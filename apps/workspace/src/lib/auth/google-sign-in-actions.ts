"use server";

import { redirect } from "next/navigation";
import { ApiError, customerApi } from "@/lib/customer-api/client";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import { beginGoogleSignIn } from "./google-sign-in";

/**
 * "Continue with Google": Business Services builds the Cognito authorize URL (Google only) from
 * this server's `state`, PKCE challenge and callback URL; the browser is then sent there.
 */
export async function startGoogleSignInAction(form: FormData): Promise<void> {
  const next = String(form.get("next") ?? "") || undefined;
  const { state, codeChallenge, redirectUri } = await beginGoogleSignIn(next);
  let url: string;
  try {
    ({ url } = await customerApi<{ url: string }>("POST", "/customer/auth/google/start", {
      body: { redirectUri, state, codeChallenge },
    }));
  } catch (error) {
    if (!(error instanceof ApiError)) throw error;
    redirect(`${WORKSPACE_ROUTES.login}?google=${encodeURIComponent(error.code)}`);
  }
  redirect(url);
}
