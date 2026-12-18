import assert from "node:assert/strict";
import { test } from "node:test";
import { isLocalOnboardingFormEnabled } from "./dev-bypass";

test("the onboarding form preview is off by default", () => {
  assert.equal(isLocalOnboardingFormEnabled({}), false);
  assert.equal(isLocalOnboardingFormEnabled({ NODE_ENV: "development" }), false);
});

test("the onboarding form preview is off outside development", () => {
  assert.equal(
    isLocalOnboardingFormEnabled({
      NODE_ENV: "production",
      WORKSPACE_LOCAL_ONBOARDING: "form",
    }),
    false,
  );
  assert.equal(
    isLocalOnboardingFormEnabled({
      NODE_ENV: "test",
      WORKSPACE_LOCAL_ONBOARDING: "form",
    }),
    false,
  );
});

test("the onboarding form preview is off on a Vercel production deploy", () => {
  assert.equal(
    isLocalOnboardingFormEnabled({
      NODE_ENV: "development",
      WORKSPACE_LOCAL_ONBOARDING: "form",
      VERCEL_ENV: "production",
    }),
    false,
  );
});

test("the onboarding form preview is on only for the three-way match", () => {
  assert.equal(
    isLocalOnboardingFormEnabled({
      NODE_ENV: "development",
      WORKSPACE_LOCAL_ONBOARDING: "form",
    }),
    true,
  );
  assert.equal(
    isLocalOnboardingFormEnabled({
      NODE_ENV: "development",
      WORKSPACE_LOCAL_ONBOARDING: "form",
      VERCEL_ENV: "preview",
    }),
    true,
  );
});
