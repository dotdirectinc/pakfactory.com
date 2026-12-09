import "server-only";
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { ApiError, customerApi, type CustomerMe } from "@/lib/customer-api/client";
import { readSession } from "@/lib/customer-api/session";
import { loginHref, refreshHref, WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Auth seam for @pakfactory/workspace (PLAT-122): the buyer comes from the platform Customer
 * API (`GET /api/v1/customer/me`) with the access token in the HttpOnly session cookies.
 * The API is the only source of access; UI components never read cookies or call the API.
 */

export type WorkspaceViewer = {
  name: string;
  email: string;
  workspaceName: string;
  initials: string;
};

/** The path being rendered, set by `proxy.ts`, so a redirect to sign-in can come back to it. */
async function currentPath(): Promise<string> {
  return (await headers()).get("x-workspace-path") ?? WORKSPACE_ROUTES.requests;
}

/**
 * The signed-in buyer's `/customer/me`. No session → sign-in; an expired access token →
 * the refresh route, which returns to the same page. Cached per request.
 */
export const loadMe = cache(async (): Promise<CustomerMe> => {
  const next = await currentPath();
  const session = await readSession();
  if (!session) redirect(loginHref(next));
  if (session.expired || !session.accessToken) redirect(refreshHref(next));
  try {
    return await customerApi<CustomerMe>("GET", "/customer/me", { accessToken: session.accessToken });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(refreshHref(next));
    throw error;
  }
});

/** The access token for an API call on behalf of the signed-in buyer. */
export async function accessToken(): Promise<string> {
  const session = await readSession();
  if (!session?.accessToken || session.expired) redirect(refreshHref(await currentPath()));
  return session.accessToken;
}

function initialsOf(name: string): string {
  const parts = name.replace(/@.*/, "").split(/[\s._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "") + (parts[1]?.[0] ?? "")).toUpperCase() || "?";
}

export async function getCurrentViewer(): Promise<WorkspaceViewer> {
  const me = await loadMe();
  const email = me.user?.email ?? "";
  const name = me.profile?.fullName || email;
  return {
    name,
    email,
    workspaceName: me.organization?.name ?? me.profile?.companyName ?? "PakFactory",
    initials: initialsOf(name),
  };
}

/** For the sign-in pages: is there a live session to skip past them? */
export async function hasLiveSession(): Promise<boolean> {
  const session = await readSession();
  return Boolean(session && !session.expired);
}
