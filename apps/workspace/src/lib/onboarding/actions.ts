"use server";

import { revalidatePath } from "next/cache";
import type { CompanyChoice, CompanyMatch } from "@/lib/account/types";
import { setNoCompanyPreference } from "@/lib/api/account";
import { findCompanyMatch, requestToCreateCompany, requestToJoinCompany } from "@/lib/api/company";
import { messageFor } from "@/lib/auth/messages";
import { accessToken } from "@/lib/auth/session";
import { customerApi } from "@/lib/customer-api/client";
import {
  profileSetupSchema,
  type ProfileSetupValues,
} from "@/lib/onboarding/schema";
import { hrefAfterSignIn, takeWebsiteReturn } from "@/lib/auth/return-next";
import { safeNext } from "@/lib/workspace/routes";

/** The terms version the buyer accepts with their profile (PLAT-134 `termsVersion`). */
const TERMS_VERSION = "2026-12";

export interface ProfileSetupState {
  error?: string;
  /** After a successful save. The client assigns this so a website return is a document navigation. */
  redirectTo?: string;
}

/** The company step after the form: a company at the buyer's email domain, or null to create one. */
export async function findCompanyMatchAction(): Promise<{ match: CompanyMatch | null; error?: string }> {
  try {
    return { match: await findCompanyMatch() };
  } catch (error) {
    return { match: null, error: messageFor(error).message };
  }
}

/**
 * First-time profile (`PUT /customer/profile`), shown while `/customer/me` says PROFILE_REQUIRED.
 * Then the company request, if any. `path` is the page the buyer opened; they land there, or on Home.
 */
export async function completeProfileAction(
  values: ProfileSetupValues,
  choice: CompanyChoice,
  path: string,
): Promise<ProfileSetupState> {
  const parsed = profileSetupSchema.parse(values);
  try {
    await customerApi("PUT", "/customer/profile", {
      accessToken: await accessToken(),
      body: {
        // No company here (ADR-0016.5 A5.6): it is asked for below, and PakFactory links it.
        fullName: `${parsed.firstName} ${parsed.lastName}`.trim(),
        firstName: parsed.firstName,
        lastName: parsed.lastName,
        phone: parsed.phone || null,
        termsVersion: TERMS_VERSION,
      },
    });
    // The name comes from the checked form, so a changed request cannot send another one.
    await setNoCompanyPreference(choice === "none");
    if (choice === "join") await requestToJoinCompany();
    if (choice === "create" && parsed.companyName) await requestToCreateCompany(parsed.companyName);
  } catch (error) {
    return { error: messageFor(error).message };
  }
  // The layout that shows this form also wraps Home: without this the browser keeps the cached form.
  revalidatePath("/", "layout");
  return { redirectTo: hrefAfterSignIn((await takeWebsiteReturn()) ?? safeNext(path)) };
}
