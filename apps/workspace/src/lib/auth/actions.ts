"use server";

import { redirect } from "next/navigation";
import { ACCOUNT_LINK_COPY } from "@/lib/copy/auth";
import { customerApi, type CognitoTokens } from "@/lib/customer-api/client";
import { pendingLinkFrom } from "@/lib/customer-api/errors";
import { clearSession, readSession, saveTokens } from "@/lib/customer-api/session";
import { emailHref, safeNext, WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import { beginAccountLink } from "./account-link";
import { takeCognitoLogout } from "./google-sign-in";
import { messageFor } from "./messages";

/**
 * Auth server actions on the platform Customer API (`/api/v1/customer/auth/*`, PLAT-133),
 * the same flow as www's `workspace` branch. Tokens live in HttpOnly cookies
 * (`lib/customer-api/session.ts`). Every action returns `{ error }` rather than throwing,
 * because a thrown Server Action error reaches the buyer as a bare digest.
 */
export interface ActionState {
  error?: string;
  /** Set when the next step needs the address the buyer just used. */
  email?: string;
  /** A confirmation to show (resend). */
  notice?: string;
}

type SignedIn = { status: "signed_in"; tokens: CognitoTokens };

const emailOf = (form: FormData) => String(form.get("email") ?? "").trim().toLowerCase();
const secret = (form: FormData, name: string) => String(form.get(name) ?? "");
const codeOf = (form: FormData) => String(form.get("code") ?? "").replace(/\s/g, "");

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
  redirect(emailHref(WORKSPACE_ROUTES.verify, email));
}

/** The emailed code. Confirming creates the PakFactory user and usually signs the buyer in. */
export async function verifyEmail(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = emailOf(form);
  const code = codeOf(form);
  if (!email || !code) return { error: "Enter your email and the code from your email.", email };
  let result: SignedIn | { status: "confirmed" };
  try {
    result = await customerApi("POST", "/customer/auth/confirm", { body: { email, code } });
  } catch (error) {
    const link = pendingLinkFrom(error);
    if (!link) return { error: messageFor(error).message, email };
    if (!link.linkable) return { error: ACCOUNT_LINK_COPY.hasPassword, email };
    // The address already has an account (e.g. from Google): add this password to it after a second code.
    try {
      await beginAccountLink({ linkToken: link.linkToken, email, method: "password", next: WORKSPACE_ROUTES.home });
    } catch (startError) {
      return { error: messageFor(startError).message, email };
    }
    redirect(WORKSPACE_ROUTES.linkAccount);
  }
  if (result.status !== "signed_in") redirect(`${WORKSPACE_ROUTES.login}?notice=confirmed`);
  await saveTokens(result.tokens);
  redirect(WORKSPACE_ROUTES.home);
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
  return { email, notice: "If that address is waiting for a code, we've sent a new one." };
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
    // The password was right; a step is outstanding.
    if (code === "email_not_confirmed") redirect(emailHref(WORKSPACE_ROUTES.verify, email));
    if (code === "password_reset_required") redirect(emailHref(WORKSPACE_ROUTES.resetPassword, email));
    return { error: message, email };
  }
  await saveTokens(tokens);
  redirect(safeNext(String(form.get("next") ?? "")));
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
  redirect(emailHref(WORKSPACE_ROUTES.resetPassword, email));
}

export async function resetPassword(_prev: ActionState, form: FormData): Promise<ActionState> {
  const email = emailOf(form);
  const code = codeOf(form);
  const password = secret(form, "password");
  if (!email || !code || !password) return { error: "Enter your email, the code and a new password.", email };
  let result: SignedIn | { status: "password_reset" };
  try {
    result = await customerApi("POST", "/customer/auth/password/reset", { body: { email, code, password } });
  } catch (error) {
    return { error: messageFor(error).message, email };
  }
  if (result.status !== "signed_in") redirect(`${WORKSPACE_ROUTES.login}?notice=password_reset`);
  await saveTokens(result.tokens);
  redirect(WORKSPACE_ROUTES.home);
}

export async function signOutAction(): Promise<void> {
  const session = await readSession();
  if (session?.refreshToken) {
    // Revokes the refresh token and every token issued from it. Sign-out never fails for the buyer.
    await customerApi("POST", "/customer/auth/sign-out", { body: { refreshToken: session.refreshToken } }).catch(
      () => undefined,
    );
  }
  // After a Google sign-in, also end Cognito's own session, so the next "Continue with Google"
  // goes to Google instead of silently reusing it. Cognito then returns to /login.
  const cognitoLogout = await takeCognitoLogout();
  await clearSession();
  redirect(cognitoLogout ?? WORKSPACE_ROUTES.login);
}
