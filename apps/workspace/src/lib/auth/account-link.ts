import "server-only";
import { cookies } from "next/headers";
import { customerApi } from "@/lib/customer-api/client";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import { readAccountLink, type AccountLink } from "./account-link-core";

/**
 * Self-serve account linking (PLAT-332, API in PLAT-331). When Google sign-in or an email
 * sign-up reaches an existing account, Business Services returns a single-use `linkToken`.
 * This server asks it to email a code to the existing account and keeps the token in an
 * HttpOnly cookie scoped to `/link-account`, so it never appears in a URL or reaches the browser's
 * scripts. The buyer then enters the code there (`account-link-actions.ts`).
 */
const COOKIE = "pfws_account_link";

const options = {
  httpOnly: true,
  // Lax: after Google, the buyer reaches /link-account through Cognito's logout redirect.
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: WORKSPACE_ROUTES.linkAccount,
  // The API's link token lives 15 minutes.
  maxAge: 15 * 60,
};

/**
 * Emails the code (`link/start`), then stores the link with the address the code went to
 * (`sentTo`, else the one the buyer typed). Throws the ApiError when the API refuses.
 */
export async function beginAccountLink(link: Omit<AccountLink, "email"> & { email?: string }): Promise<void> {
  const started = await customerApi<{ sentTo?: unknown } | undefined>("POST", "/customer/auth/link/start", {
    body: { linkToken: link.linkToken },
  });
  const email = typeof started?.sentTo === "string" ? started.sentTo : (link.email ?? "");
  (await cookies()).set(COOKIE, JSON.stringify({ ...link, email }), options);
}

export async function readPendingAccountLink(): Promise<AccountLink | null> {
  return readAccountLink((await cookies()).get(COOKIE)?.value);
}

export async function clearAccountLink(): Promise<void> {
  (await cookies()).delete({ name: COOKIE, path: options.path });
}
