import "server-only";
import { cookies } from "next/headers";
import { customerApi, type CustomerMe } from "@/lib/customer-api/client";
import { readSession } from "@/lib/customer-api/session";
import { hrefAfterSignIn, isAllowedWebsiteReturn, WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Holds an allowed website return URL while a buyer finishes first-time set-up
 * on the workspace (ADR-030). After set-up they go back to that website page.
 */
const COOKIE = "pfws_return_next";
const ONE_HOUR = 60 * 60;

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
  path: "/",
};

export async function rememberWebsiteReturn(next: string): Promise<void> {
  if (!isAllowedWebsiteReturn(next)) return;
  (await cookies()).set(COOKIE, next, { ...cookieOptions, maxAge: ONE_HOUR });
}

export async function takeWebsiteReturn(): Promise<string | null> {
  const store = await cookies();
  const value = store.get(COOKIE)?.value ?? null;
  if (value) store.delete(COOKIE);
  return value && isAllowedWebsiteReturn(value) ? value : null;
}

/**
 * After a successful sign-in: a website return that still needs workspace set-up
 * lands on Home (the layout shows the form in place). Anyone else goes to `next`.
 */
export async function destinationAfterSignIn(next: string): Promise<string> {
  if (!isAllowedWebsiteReturn(next)) return next;
  const session = await readSession();
  if (!session?.accessToken) return next;
  try {
    const me = await customerApi<CustomerMe>("GET", "/customer/me", { accessToken: session.accessToken });
    if (me.status === "PROFILE_REQUIRED" || me.status === "REGISTRATION_INCOMPLETE") {
      await rememberWebsiteReturn(next);
      return WORKSPACE_ROUTES.home;
    }
  } catch {
    // The website can still use the session; set-up can wait for a later workspace visit.
  }
  return next;
}

export { hrefAfterSignIn };
