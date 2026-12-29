"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { safeNext } from "@pakfactory/supabase/session";
import { clearSharedWorkspaceCookies } from "@/lib/auth/shared-session";
import { workspaceOrigin } from "@/lib/auth/workspace-signin";
import { customerApi, type CognitoTokens } from "@/lib/customer-api/client";
import { clearSession, readSession, saveTokens } from "@/lib/customer-api/session";
import { messageFor } from "./platform-messages";

/**
 * Auth server actions on the platform Customer API (`/api/v1/customer/auth/*`, PLAT-133).
 *
 * `workspace` branch only: this replaces the Supabase implementation so the existing
 * forms (sign-up, verify, resend, login, forgot/reset password) talk to Business
 * Services and Cognito instead. Names and `ActionState` are unchanged, so no form
 * changed. Tokens live in HttpOnly cookies (`lib/customer-api/session.ts`).
 *
 * Every action returns `{ error }` instead of throwing, for the same reason as before:
 * a thrown Server Action error reaches the buyer as a bare digest.
 */
export interface ActionState {
  error?: string;
  /** Set when the next step needs the address the buyer just used. */
  email?: string;
}

type SignedIn = { status: "signed_in"; tokens: CognitoTokens };

const emailOf = (form: FormData) => String(form.get("email") ?? "").trim().toLowerCase();
const secret = (form: FormData, name: string) => String(form.get(name) ?? "");
const codeOf = (form: FormData) => String(form.get("token") ?? "").replace(/\s/g, "");
const verifyUrl = (email: string) => `/verify?email=${encodeURIComponent(email)}`;

export async function signUp(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = emailOf(form);
  const password = secret(form, "password");
  if (!email || !password) return { error: "Enter your email and a password.", email };

  try {
    // 202 for a new address and for an unconfirmed one alike, so this cannot probe accounts.
    await customerApi("POST", "/customer/auth/sign-up", { body: { email, password } });
  } catch (error) {
    return { error: messageFor(error).message, email };
  }
  redirect(verifyUrl(email));
}

/** The 6-digit code. Confirming creates the PakFactory user and usually signs the buyer in. */
export async function verifyEmail(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = emailOf(form);
  const code = codeOf(form);
  if (!code) return { error: "Enter the code from your email.", email };

  let result: SignedIn | { status: "confirmed" };
  try {
    result = await customerApi("POST", "/customer/auth/confirm", { body: { email, code } });
  } catch (error) {
    return { error: messageFor(error).message, email };
  }
  if (result.status !== "signed_in") redirect("/login?error=confirmed");
  await saveTokens(result.tokens);
  redirect("/account");
}

export async function resendCode(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = emailOf(form);
  if (!email) return { error: "Enter your email first." };
  try {
    await customerApi("POST", "/customer/auth/resend", { body: { email } });
  } catch (error) {
    // Only rate limiting is worth showing; anything else would hint whether the address exists.
    const { code, message } = messageFor(error);
    if (code === "rate_limited" || code === "http_403") return { error: message, email };
  }
  return { email };
}

export async function signIn(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = emailOf(form);
  const password = secret(form, "password");
  if (!email || !password) return { error: "Enter your email and password.", email };

  let tokens: CognitoTokens;
  try {
    ({ tokens } = await customerApi<{ tokens: CognitoTokens }>("POST", "/customer/auth/sign-in", {
      body: { email, password },
    }));
  } catch (error) {
    const { code, message } = messageFor(error);
    // The password was right; there is a step outstanding.
    if (code === "email_not_confirmed") redirect(verifyUrl(email));
    if (code === "password_reset_required") redirect(`/reset-password?email=${encodeURIComponent(email)}`);
    return { error: message, email };
  }
  await saveTokens(tokens);
  redirect(safeNext(String(form.get("next") ?? "") || undefined));
}

export async function requestPasswordReset(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = emailOf(form);
  if (!email) return { error: "Enter your email.", email };
  try {
    await customerApi("POST", "/customer/auth/password/forgot", { body: { email } });
  } catch (error) {
    // Same answer either way, so the form is no account oracle; logged so a broken sender shows.
    console.error("[auth] password/forgot failed", (error as { code?: string }).code ?? "unknown");
  }
  redirect(`/reset-password?email=${encodeURIComponent(email)}`);
}

export async function resetPassword(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = emailOf(form);
  const code = codeOf(form);
  const password = secret(form, "password");
  if (!code || !password) return { error: "Enter the code and a new password.", email };

  let result: SignedIn | { status: "password_reset" };
  try {
    result = await customerApi("POST", "/customer/auth/password/reset", { body: { email, code, password } });
  } catch (error) {
    return { error: messageFor(error).message, email };
  }
  if (result.status !== "signed_in") redirect("/login?error=password_reset");
  await saveTokens(result.tokens);
  redirect("/account");
}

/** Reset-by-email for the signed-in buyer. The address comes from the API, never a form field. */
export async function sendPasswordResetForCurrentUser(): Promise<void> {
  const session = await readSession();
  if (!session?.accessToken) redirect("/login");
  const me = await customerApi<{ user: { email: string | null } | null }>("GET", "/customer/me", {
    accessToken: session.accessToken,
  }).catch(() => null);
  const email = me?.user?.email;
  if (!email) redirect("/login");
  const form = new FormData();
  form.set("email", email);
  await requestPasswordReset({}, form);
}

export async function signOut(): Promise<void> {
  const session = await readSession();
  if (session?.refreshToken) {
    // Revokes the refresh token and every token issued from it. Sign-out never fails for the buyer.
    await customerApi("POST", "/customer/auth/sign-out", { body: { refreshToken: session.refreshToken } }).catch(
      () => undefined,
    );
  }
  await clearSession();
  await clearSharedWorkspaceCookies();
  const origin = workspaceOrigin();
  if (origin) {
    const referer = (await headers()).get("referer");
    const next = referer && /^https?:\/\//.test(referer) ? referer : "";
    const signOut = new URL("/auth/sign-out", origin);
    if (next) signOut.searchParams.set("next", next);
    redirect(signOut.toString());
  }
  redirect("/login");
}
