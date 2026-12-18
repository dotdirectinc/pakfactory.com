import assert from "node:assert/strict";
import { test } from "node:test";
import { onboardingHref, safeNext, WORKSPACE_ROUTES } from "./routes";

test("safeNext keeps relative paths with their query", () => {
  assert.equal(safeNext("/settings/profile"), "/settings/profile");
  assert.equal(safeNext("/requests?page=2"), "/requests?page=2");
});

test("safeNext falls back when empty", () => {
  assert.equal(safeNext(undefined), WORKSPACE_ROUTES.home);
  assert.equal(safeNext(null), WORKSPACE_ROUTES.home);
  assert.equal(safeNext(""), WORKSPACE_ROUTES.home);
  assert.equal(safeNext(undefined, "/requests"), "/requests");
});

test("safeNext rejects open redirects", () => {
  for (const value of [
    "https://evil.example",
    "//evil.example",
    "/\\evil.example",
    "\\\\evil.example",
    "/\t/evil.example",
    "/\n/evil.example",
    "javascript:alert(1)",
    "evil.example",
  ]) {
    assert.equal(safeNext(value), WORKSPACE_ROUTES.home, JSON.stringify(value));
  }
});

test("safeNext rejects the onboarding path so a finished save does not loop", () => {
  assert.equal(safeNext("/onboarding"), WORKSPACE_ROUTES.home);
  assert.equal(safeNext("/onboarding?next=/requests"), WORKSPACE_ROUTES.home);
  assert.equal(safeNext("/onboarding/extra"), WORKSPACE_ROUTES.home);
});

test("onboardingHref keeps a safe return path", () => {
  assert.equal(onboardingHref(), WORKSPACE_ROUTES.onboarding);
  assert.equal(onboardingHref(null), WORKSPACE_ROUTES.onboarding);
  assert.equal(onboardingHref("/requests"), "/onboarding?next=%2Frequests");
  assert.equal(onboardingHref("/settings/profile?tab=1"), "/onboarding?next=%2Fsettings%2Fprofile%3Ftab%3D1");
  assert.equal(onboardingHref("/onboarding"), WORKSPACE_ROUTES.onboarding);
  assert.equal(onboardingHref("//evil.example"), WORKSPACE_ROUTES.onboarding);
  assert.equal(onboardingHref("/"), WORKSPACE_ROUTES.onboarding);
});
