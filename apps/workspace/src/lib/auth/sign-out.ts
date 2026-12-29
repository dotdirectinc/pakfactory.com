import "server-only";
import { takeCognitoLogout } from "@/lib/auth/google-sign-in";
import { customerApi } from "@/lib/customer-api/client";
import { clearSession, readSession } from "@/lib/customer-api/session";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Ends the workspace session: revoke the refresh token, clear every session cookie
 * (including the parent-domain access cookies), and return where to send the buyer.
 * Sign-out never fails for the buyer.
 */
export async function endWorkspaceSession(): Promise<string> {
  const session = await readSession();
  if (session?.refreshToken) {
    await customerApi("POST", "/customer/auth/sign-out", { body: { refreshToken: session.refreshToken } }).catch(
      () => undefined,
    );
  }
  const cognitoLogout = await takeCognitoLogout();
  await clearSession();
  return cognitoLogout ?? WORKSPACE_ROUTES.login;
}
