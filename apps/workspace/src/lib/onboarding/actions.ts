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
        fullName: text(form, "fullName"),
        companyName: text(form, "companyName"),
        companyWebsite: optional(form, "companyWebsite"),
        phone: optional(form, "phone"),
        country: optional(form, "country")?.toUpperCase() ?? null,
        termsVersion: TERMS_VERSION,
      },
    });
  } catch (error) {
    return { error: messageFor(error).message };
  }
  redirect(WORKSPACE_ROUTES.home);
}
