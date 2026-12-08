"use server";

import { redirect } from "next/navigation";
import { customerApi, type CustomerProfile } from "@/lib/customer-api/client";
import { readSession } from "@/lib/customer-api/session";
import { messageFor } from "@/lib/auth/platform-messages";

/** The terms version the buyer accepts with their profile (PLAT-134 `termsVersion`). */
const TERMS_VERSION = "2026-12";

export interface ProfileFormState {
  error?: string;
}

const text = (form: FormData, name: string) => String(form.get(name) ?? "").trim();

export async function saveProfile(_state: ProfileFormState, form: FormData): Promise<ProfileFormState> {
  const session = await readSession();
  if (!session?.accessToken || session.expired) redirect("/auth/refresh?next=/account");
  if (form.get("acceptTerms") !== "on") return { error: "Accept the terms and privacy policy to continue." };
  const optional = (name: string) => text(form, name) || null;
  try {
    await customerApi<{ profile: CustomerProfile }>("PUT", "/customer/profile", {
      accessToken: session.accessToken,
      body: {
        fullName: text(form, "fullName"),
        companyName: text(form, "companyName"),
        companyWebsite: optional("companyWebsite"),
        phone: optional("phone"),
        country: optional("country")?.toUpperCase() ?? null,
        termsVersion: TERMS_VERSION,
      },
    });
  } catch (error) {
    return { error: messageFor(error).message };
  }
  redirect("/account");
}

/** Type-ahead over staff-imported organizations. Picking one only fills in the company name. */
export async function searchOrganizations(query: string): Promise<{ id: string; name: string }[]> {
  const session = await readSession();
  const trimmed = query.trim();
  if (!session?.accessToken || session.expired || trimmed.length < 3 || trimmed.length > 100) return [];
  try {
    const { organizations } = await customerApi<{ organizations: { id: string; name: string }[] }>(
      "GET",
      `/customer/organizations?query=${encodeURIComponent(trimmed)}`,
      { accessToken: session.accessToken },
    );
    return organizations;
  } catch {
    return [];
  }
}
