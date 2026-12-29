import assert from "node:assert/strict";
import { test } from "node:test";
import type { CustomerStatus } from "@/lib/customer-api/client";
import { safeNext } from "./routes";
import { needsOnboardingScreen, screenFor, type StatusScreen } from "./status-gate";

/**
 * What the workspace layout renders for a status (+ local preview), on the URL the buyer opened:
 * the gate screen in place, or the page. `path` is where a save lands (PLAT-219).
 */
function workspaceScreen(
  status: CustomerStatus,
  currentPath: string,
  localPreview = false,
): { screen: StatusScreen | "page"; path: string } {
  const screen = screenFor(status);
  const path = safeNext(currentPath);
  if (!needsOnboardingScreen(screen, localPreview)) return { screen: "page", path };
  return { screen: screen === "workspace" ? "profile-required" : screen, path };
}

// PLAT-230 / PLAT-219: each /customer/me status maps to the expected screen, without a redirect.

test("PROFILE_REQUIRED shows the form in place and keeps the deep link", () => {
  assert.deepEqual(workspaceScreen("PROFILE_REQUIRED", "/requests?page=2"), {
    screen: "profile-required",
    path: "/requests?page=2",
  });
  assert.deepEqual(workspaceScreen("PROFILE_REQUIRED", "/settings/profile"), {
    screen: "profile-required",
    path: "/settings/profile",
  });
});

test("REGISTRATION_INCOMPLETE shows the finishing-sign-up screen in place", () => {
  assert.deepEqual(workspaceScreen("REGISTRATION_INCOMPLETE", "/"), {
    screen: "registration-incomplete",
    path: "/",
  });
});

test("ONBOARDING_PENDING and ACTIVE open the page", () => {
  for (const status of ["ONBOARDING_PENDING", "ACTIVE"] as const) {
    assert.deepEqual(workspaceScreen(status, "/requests"), { screen: "page", path: "/requests" });
  }
});

test("local preview shows the form even when the account is already active", () => {
  assert.equal(workspaceScreen("ACTIVE", "/requests", true).screen, "profile-required");
  assert.equal(workspaceScreen("ONBOARDING_PENDING", "/", true).screen, "profile-required");
});

test("an unsafe current path saves back to Home", () => {
  assert.equal(workspaceScreen("PROFILE_REQUIRED", "//evil.example").path, "/");
  assert.equal(workspaceScreen("PROFILE_REQUIRED", "/onboarding?next=/requests").path, "/");
});

test("an allowed website return URL is kept through set-up", () => {
  const previous = process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
  process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = "dev.pakfactory.com";
  try {
    assert.equal(
      workspaceScreen("PROFILE_REQUIRED", "https://dev.pakfactory.com/products/mailer-box").path,
      "https://dev.pakfactory.com/products/mailer-box",
    );
    assert.equal(workspaceScreen("PROFILE_REQUIRED", "https://evil.example/").path, "/");
  } finally {
    if (previous === undefined) delete process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
    else process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = previous;
  }
});
