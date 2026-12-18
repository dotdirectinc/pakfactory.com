import assert from "node:assert/strict";
import { test } from "node:test";
import { safeNext, WORKSPACE_ROUTES } from "./routes";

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