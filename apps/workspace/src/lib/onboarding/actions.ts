"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { messageFor } from "@/lib/auth/messages";
import { accessToken } from "@/lib/auth/session";
import { customerApi } from "@/lib/customer-api/client";
import {
  profileSetupSchema,
  type ProfileSetupValues,
} from "@/lib/onboarding/schema";
import { safeNext } from "@/lib/workspace/routes";

/** The terms version the buyer accepts with their profile (PLAT-134 `termsVersion`). */
const TERMS_VERSION = "2026-12";

export interface ProfileSetupState {
  error?: string;
}

/**
 * First-time profile (`PUT /customer/profile`), shown while `/customer/me` says PROFILE_REQUIRED.
 * `path` is the page the buyer opened; they land there, or on Home.
 */
export async function completeProfileAction(
  values: ProfileSetupValues,
  path: string,
): Promise<ProfileSetupState> {
  const parsed = profileSetupSchema.parse(values);
  try {
    await customerApi("PUT", "/customer/profile", {
      accessToken: await accessToken(),
      body: {
        // No company here (ADR-0016.5 A5.6): it is the organization PakFactory links the buyer to.
        fullName: `${parsed.firstName} ${parsed.lastName}`.trim(),
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        phone: null,
        termsVersion: TERMS_VERSION,
      },
    });
  } catch (error) {
    return { error: messageFor(error).message };
  }
  // The layout that shows this form also wraps Home: without this the browser keeps the cached form.
  revalidatePath("/", "layout");
  redirect(safeNext(path));
}
