import type { CustomerStatus } from "@/lib/customer-api/client";

/**
 * Which screen a signed-in customer gets for their `/customer/me` status (PLAT-133 AC 2).
 * - REGISTRATION_INCOMPLETE: no PakFactory user yet; signing in again repairs it.
 * - PROFILE_REQUIRED: the onboarding form.
 * - ONBOARDING_PENDING and ACTIVE: the Workspace. Onboarding is complete once the profile is
 *   saved; a customer without an organization has no business data until an organization link
 *   exists (created when they submit an RFQ, outside PLAT-133).
 */
export type StatusScreen = "registration-incomplete" | "profile-required" | "workspace";

export function screenFor(status: CustomerStatus): StatusScreen {
  switch (status) {
    case "REGISTRATION_INCOMPLETE":
      return "registration-incomplete";
    case "PROFILE_REQUIRED":
      return "profile-required";
    case "ONBOARDING_PENDING":
    case "ACTIVE":
      return "workspace";
  }
}

/**
 * Whether the workspace layout shows a set-up screen in place of the page (PLAT-219).
 * `localPreview` is the development-only form flag (PLAT-230 / local preview).
 */
export function needsOnboardingScreen(screen: StatusScreen, localPreview = false): boolean {
  return screen === "registration-incomplete" || screen === "profile-required" || localPreview;
}
