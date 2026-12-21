"use server";

import { redirect } from "next/navigation";
import { customerApi, type CognitoTokens } from "@/lib/customer-api/client";
import { saveTokens } from "@/lib/customer-api/session";
import { ACCOUNT_LINK_COPY } from "@/lib/copy/auth";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import type { ActionState } from "./actions";
import { clearAccountLink, readPendingAccountLink } from "./account-link";
import { messageFor } from "./messages";

/** Codes after which the link token is spent: start over from sign-in. */
const SPENT = new Set(["link_expired", "link_locked"]);

const startOver = (reason: string) => redirect(`${WORKSPACE_ROUTES.login}?notice=${reason}`);

/** The emailed code: add the new sign-in method to the existing account and sign the buyer in. */
export async function confirmAccountLink(_prev: ActionState, form: FormData): Promise<ActionState> {
  const link = await readPendingAccountLink();
  if (!link) return startOver("link_expired");
  const code = String(form.get("code") ?? "").replace(/\s/g, "");
  if (!code) return { error: "Enter the code from your email." };
  let tokens: CognitoTokens;
  try {
    ({ tokens } = await customerApi<{ status: "signed_in"; tokens: CognitoTokens }>("POST", "/customer/auth/link/confirm", {
      body: { linkToken: link.linkToken, code },
    }));
  } catch (error) {
    const { code: reason, message } = messageFor(error);
    if (SPENT.has(reason)) {
      await clearAccountLink();
      startOver(reason);
    }
    return { error: message };
  }
  await clearAccountLink();
  await saveTokens(tokens);
  redirect(link.next);
}

export async function resendAccountLink(): Promise<ActionState> {
  const link = await readPendingAccountLink();
  if (!link) return startOver("link_expired");
  try {
    await customerApi("POST", "/customer/auth/link/resend", { body: { linkToken: link.linkToken } });
  } catch (error) {
    const { code: reason, message } = messageFor(error);
    if (SPENT.has(reason)) {
      await clearAccountLink();
      startOver(reason);
    }
    return { error: message };
  }
  return { notice: ACCOUNT_LINK_COPY.resent };
}
