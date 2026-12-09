"use server";

import { redirect } from "next/navigation";
import { messageFor } from "@/lib/auth/messages";
import { accessToken } from "@/lib/auth/session";
import { customerApi } from "@/lib/customer-api/client";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/** The terms version the buyer accepts with their profile (PLAT-134 `termsVersion`). */
const TERMS_VERSION = "2026-12";

export interface ProfileSetupState {
  error?: string;
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();
const optional = (form: FormData, name: string) => text(form, name) || null;

/** First-time profile (`PUT /customer/profile`), shown while `/customer/me` says PROFILE_REQUIRED. */
export async function completeProfileAction(_state: ProfileSetupState, form: FormData): Promise<ProfileSetupState> {
  if (form.get("acceptTerms") !== "on") return { error: "Accept the terms and privacy policy to continue." };
  try {
    await customerApi("PUT", "/customer/profile", {
      accessToken: await accessToken(),
      body: {
        // No company here (ADR-0016.5 A5.6): it is the organization PakFactory links the buyer to.
        fullName: `${text(form, "firstName")} ${text(form, "lastName")}`.trim(),
        firstName: text(form, "firstName"),
        lastName: text(form, "lastName"),
        phone: optional(form, "phone"),
        termsVersion: TERMS_VERSION,
      },
    });
  } catch (error) {
    return { error: messageFor(error).message };
  }
  redirect(WORKSPACE_ROUTES.home);
}
