import assert from "node:assert/strict";
import { test } from "node:test";
import { screenFor } from "./status-gate";

// PLAT-133 AC 2: each /customer/me status opens the right screen.
test("REGISTRATION_INCOMPLETE asks the customer to sign in again", () => {
  assert.equal(screenFor("REGISTRATION_INCOMPLETE"), "registration-incomplete");
});

test("PROFILE_REQUIRED shows the onboarding form", () => {
  assert.equal(screenFor("PROFILE_REQUIRED"), "profile-required");
});

test("ONBOARDING_PENDING opens the Workspace: onboarding is complete without an organization", () => {
  assert.equal(screenFor("ONBOARDING_PENDING"), "workspace");
});

test("ACTIVE opens the Workspace", () => {
  assert.equal(screenFor("ACTIVE"), "workspace");
});
