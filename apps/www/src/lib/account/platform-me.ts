import "server-only";
import { redirect } from "next/navigation";
import { ApiError, customerApi, type CustomerMe } from "@/lib/customer-api/client";
import { readSession } from "@/lib/customer-api/session";

const loginUrl = (next: string) => `/login?next=${encodeURIComponent(next)}`;
const refreshUrl = (next: string) => `/auth/refresh?next=${encodeURIComponent(next)}`;

/**
 * The signed-in buyer, from `GET /api/v1/customer/me` (`workspace` branch). The API is
 * the only source of access; screens follow `status`. No session → login; an expired
 * access token → the refresh route, which returns to `next`.
 */
export async function loadMe(next: string): Promise<CustomerMe> {
  const session = await readSession();
  if (!session) redirect(loginUrl(next));
  if (session.expired || !session.accessToken) redirect(refreshUrl(next));
  try {
    return await customerApi<CustomerMe>("GET", "/customer/me", { accessToken: session.accessToken });
  } catch (error) {
    if (error instanceof ApiError && error.status === 401) redirect(refreshUrl(next));
    throw error;
  }
}

/** For the login and sign-up pages: is there a live session to skip past them? */
export async function hasLiveSession(): Promise<boolean> {
  const session = await readSession();
  return Boolean(session && !session.expired);
}
