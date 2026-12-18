import assert from "node:assert/strict";
import { test } from "node:test";
import type { CustomerStatus } from "@/lib/customer-api/client";
import { onboardingHref, WORKSPACE_ROUTES } from "./routes";
import { needsOnboardingScreen, screenFor } from "./status-gate";

/** What the workspace layout does: status (+ local preview) → `/onboarding?next=` or stay. */
function workspaceOnboardingRedirect(
  status: CustomerStatus,
  currentPath: string,
  localPreview = false,
): string | null {
  if (!needsOnboardingScreen(screenFor(status), localPreview)) return null;
  return onboardingHref(currentPath);
}

// PLAT-230: each /customer/me status maps to the expected screen and redirect.

test("PROFILE_REQUIRED sends the buyer to /onboarding and keeps the deep link", () => {
  assert.equal(screenFor("PROFILE_REQUIRED"), "profile-required");
  assert.equal(
    workspaceOnboardingRedirect("PROFILE_REQUIRED", "/requests?page=2"),
    "/onboarding?next=%2Frequests%3Fpage%3D2",
  );
  assert.equal(
    workspaceOnboardingRedirect("PROFILE_REQUIRED", "/settings/profile"),
    "/onboarding?next=%2Fsettings%2Fprofile",
  );
});

test("REGISTRATION_INCOMPLETE also goes to /onboarding", () => {
  assert.equal(screenFor("REGISTRATION_INCOMPLETE"), "registration-incomplete");
  assert.equal(
    workspaceOnboardingRedirect("REGISTRATION_INCOMPLETE", "/"),
    WORKSPACE_ROUTES.onboarding,
  );
});

test("ONBOARDING_PENDING and ACTIVE stay in the workspace", () => {
  for (const status of ["ONBOARDING_PENDING", "ACTIVE"] as const) {
    assert.equal(screenFor(status), "workspace");
    assert.equal(workspaceOnboardingRedirect(status, "/requests"), null);
  }
});

test("local preview forces /onboarding even when the account is already active", () => {
  assert.equal(
    workspaceOnboardingRedirect("ACTIVE", "/requests", true),
    "/onboarding?next=%2Frequests",
  );
  assert.equal(
    workspaceOnboardingRedirect("ONBOARDING_PENDING", "/", true),
    WORKSPACE_ROUTES.onboarding,
  );
});

test("a deep link that is already /onboarding does not nest next=", () => {
  assert.equal(
    workspaceOnboardingRedirect("PROFILE_REQUIRED", "/onboarding"),
    WORKSPACE_ROUTES.onboarding,
  );
  assert.equal(
    workspaceOnboardingRedirect("PROFILE_REQUIRED", "/onboarding?next=/requests"),
    WORKSPACE_ROUTES.onboarding,
  );
});
