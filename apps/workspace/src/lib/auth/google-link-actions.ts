"use server";

import { redirect } from "next/navigation";
import { startGoogleLink, unlinkGoogle } from "@/lib/api/google-link";
import { ApiError } from "@/lib/customer-api/client";
import { clearSession } from "@/lib/customer-api/session";
import { loginHref, WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Settings → Sign-in methods. Both actions end in a redirect: to Google (start), or back to
 * Settings with `?google=<result>` for the page to show. Linking and unlinking need a sign-in
 * in the last 10 minutes; otherwise the buyer signs in again and comes back to Settings.
 */

const settingsWith = (result: string) =>
  `${WORKSPACE_ROUTES.settingsProfile}?google=${encodeURIComponent(result)}`;

/** Sign out locally, then sign in again and return to Settings. */
async function reauthenticate(): Promise<never> {
  await clearSession();
  redirect(`${loginHref(WORKSPACE_ROUTES.settingsProfile)}&notice=reauth_google`);
}

function resultOf(error: unknown): string {
  if (error instanceof ApiError) return error.code;
  throw error;
}

export async function startGoogleLinkAction(): Promise<void> {
  let url: string;
  try {
    url = await startGoogleLink();
  } catch (error) {
    const result = resultOf(error);
    if (result === "REAUTHENTICATION_REQUIRED") return reauthenticate();
    redirect(settingsWith(result));
  }
  redirect(url);
}

export async function unlinkGoogleAction(): Promise<void> {
  try {
    await unlinkGoogle();
  } catch (error) {
    const result = resultOf(error);
    if (result === "REAUTHENTICATION_REQUIRED") return reauthenticate();
    redirect(settingsWith(result));
  }
  redirect(settingsWith("unlinked"));
}
