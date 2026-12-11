import type { GoogleLinkStatus } from "@/lib/api/google-link";

/**
 * What Settings → Sign-in methods shows for Google.
 *
 * - `linked`: a password account with Google linked; it can unlink.
 * - `google-only`: an account created with Google. The API reports its own Google identity as
 *   linked but not linkable; it has no password, so Google is its only sign-in and the API
 *   refuses an unlink (`GOOGLE_FIRST_ACCOUNT`). No Unlink button.
 * - `not-linked`: a password account without Google; it can link.
 * - `not-linkable`: neither (for example a disabled account); no action.
 */
export type GoogleSignInMethod = "linked" | "google-only" | "not-linked" | "not-linkable";

export function googleSignInMethod(status: GoogleLinkStatus): GoogleSignInMethod {
  if (status.linked) return status.linkable ? "linked" : "google-only";
  return status.linkable ? "not-linked" : "not-linkable";
}
