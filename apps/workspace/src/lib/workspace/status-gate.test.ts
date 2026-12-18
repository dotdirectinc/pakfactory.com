import assert from "node:assert/strict";
import { test } from "node:test";
import { needsOnboardingScreen, screenFor } from "./status-gate";

// PLAT-133 AC 2 / PLAT-230: each /customer/me status opens the right screen.
test("REGISTRATION_INCOMPLETE asks the customer to sign in again", () => {
  assert.equal(screenFor("REGISTRATION_INCOMPLETE"), "registration-incomplete");
  assert.equal(needsOnboardingScreen("registration-incomplete"), true);
});

test("PROFILE_REQUIRED shows the onboarding form", () => {
  assert.equal(screenFor("PROFILE_REQUIRED"), "profile-required");
  assert.equal(needsOnboardingScreen("profile-required"), true);
});

test("ONBOARDING_PENDING opens the Workspace: onboarding is complete without an organization", () => {
  assert.equal(screenFor("ONBOARDING_PENDING"), "workspace");
  assert.equal(needsOnboardingScreen("workspace"), false);
});

test("ACTIVE opens the Workspace", () => {
  assert.equal(screenFor("ACTIVE"), "workspace");
  assert.equal(needsOnboardingScreen("workspace"), false);
});

test("local preview treats the workspace screen as onboarding", () => {
  assert.equal(needsOnboardingScreen("workspace", true), true);
  assert.equal(needsOnboardingScreen("profile-required", true), true);
});
