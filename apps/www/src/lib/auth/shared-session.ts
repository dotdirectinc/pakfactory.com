import "server-only";
import { cookies } from "next/headers";
import { customerApi, type CustomerMe } from "@/lib/customer-api/client";
import { readSession } from "@/lib/customer-api/session";
import {
  clearSharedWorkspaceCookieWrites,
  WORKSPACE_ACCESS,
  WORKSPACE_EXPIRES,
} from "@/lib/auth/shared-cookie-clear";

/**
 * A live Customer access token: the website's own live session first, then the shared
 * workspace cookie. An expired website session falls through so a workspace sign-in
 * still counts on the website (ADR-030).
 */
export async function readSignedInAccessToken(now = Date.now()): Promise<string | null> {
  const own = await readSession();
  if (own?.accessToken && !own.expired) return own.accessToken;
  const store = await cookies();
  const shared = store.get(WORKSPACE_ACCESS)?.value;
  const expiresAt = Number(store.get(WORKSPACE_EXPIRES)?.value) || 0;
  if (shared && expiresAt > now + 30_000) return shared;
  return null;
}

export async function loadSignedInMe(): Promise<CustomerMe | null> {
  const token = await readSignedInAccessToken();
  if (!token) return null;
  try {
    return await customerApi<CustomerMe>("GET", "/customer/me", { accessToken: token });
  } catch {
    return null;
  }
}

/** Clears the parent-domain workspace cookies the website can see. Refresh stays on the workspace host. */
export async function clearSharedWorkspaceCookies(): Promise<void> {
  clearSharedWorkspaceCookieWrites(await cookies());
}

export function identityFromMe(me: CustomerMe): {
  email: string;
  firstName: string;
  lastName: string;
  provider: string;
} | null {
  const email = me.user?.email ?? "";
  if (!email && !me.profile?.fullName) return null;
  const full = me.profile?.fullName?.trim() ?? "";
  const [firstName = "", ...rest] = full.split(/\s+/).filter(Boolean);
  return {
    email,
    firstName,
    lastName: rest.join(" "),
    provider: "email",
  };
}
