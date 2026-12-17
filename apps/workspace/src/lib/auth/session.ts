import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { companyOf, workspaceNameOf } from "@/lib/account/rules";
import { ApiError, customerApi, type CognitoTokens, type CustomerMe } from "@/lib/customer-api/client";
import { isRefreshRejected } from "@/lib/customer-api/errors";
import { clearSession, readSession, saveTokens, type Session } from "@/lib/customer-api/session";
import { expiredHref, loginHref, refreshHref, WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Auth seam for @pakfactory/workspace (PLAT-122): the buyer comes from the platform Customer
 * API (`GET /api/v1/customer/me`) with the access token in the HttpOnly session cookies.
 * The API is the only source of access; UI components never read cookies or call the API.
 */

export type WorkspaceViewer = {
  name: string;
  email: string;
  /** The company, or the buyer's name until PakFactory links one. */
  workspaceName: string;
  workspaceInitials: string;
  company: string | null;
  initials: string;
};

/** The path being rendered, set by `proxy.ts`, so a redirect to sign-in can come back to it. */
async function currentPath(): Promise<string> {
  return (await headers()).get("x-workspace-path") ?? WORKSPACE_ROUTES.home;
}

/**
 * Renews the session and returns the new access token, or clears the session and returns null when
 * it cannot be renewed. Throws on a temporary API failure and keeps the session. It writes cookies,
 * so only route handlers and server actions may call it.
 */
export async function renewSession(session: Session | null): Promise<string | null> {
  if (session?.refreshToken && session.username) {
    try {
      // Cognito needs the username with the refresh token.
      const { tokens } = await customerApi<{ tokens: CognitoTokens }>("POST", "/customer/auth/refresh", {
        body: { refreshToken: session.refreshToken, username: session.username },
      });
      await saveTokens(tokens);
      return tokens.accessToken;
    } catch (error) {
      if (!isRefreshRejected(error)) throw error;
    }
  }
  await clearSession();
  return null;
}

/**
 * A usable access token. A server action renews an expired one itself, so what the buyer submitted
 * is kept; a page cannot write cookies and goes through the refresh route.
 */
async function usableToken(session: Session | null, next: string): Promise<string> {
  if (session?.accessToken && !session.expired) return session.accessToken;
  if (!(await headers()).has("next-action")) redirect(refreshHref(next));
  return (await renewSession(session)) ?? redirect(expiredHref(next));
}

/**
 * The signed-in buyer's `/customer/me`. No session → sign-in; an expired access token →
 * the refresh route, which returns to the same page. Cached per request.
 */
export const loadMe = cache(async (): Promise<CustomerMe> => {
  const next = await currentPath();
  const session = await readSession();
  if (!session) redirect(loginHref(next));
  const token = await usableToken(session, next);
  try {
    return await customerApi<CustomerMe>("GET", "/customer/me", { accessToken: token });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(refreshHref(next));
    throw error;
  }
});

/** The access token for an API call on behalf of the signed-in buyer. */
export async function accessToken(): Promise<string> {
  return usableToken(await readSession(), await currentPath());
}

function initialsOf(name: string): string {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export async function getCurrentViewer(): Promise<WorkspaceViewer> {
  const me = await loadMe();
  const email = me.user?.email ?? "";
  const name = me.profile?.fullName || email;
  const workspaceName = workspaceNameOf(me);
  return {
    name,
    email,
    workspaceName,
    workspaceInitials: initialsOf(workspaceName),
    company: companyOf(me)?.name ?? null,
    initials: initialsOf(name),
  };
}

/** For the sign-in pages: is there a live session to skip past them? */
export async function hasLiveSession(): Promise<boolean> {
  const session = await readSession();
  return Boolean(session && !session.expired);
}
