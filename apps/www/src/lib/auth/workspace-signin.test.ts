import assert from "node:assert/strict";
import { test } from "node:test";
import {
  workspaceAccountHref,
  workspaceHandoffUrl,
  workspaceHref,
  workspaceLoginHref,
  workspaceOrigin,
  workspaceSignUpHref,
} from "./workspace-signin";

function withOrigin(value: string | undefined, run: () => void) {
  const previous = process.env.NEXT_PUBLIC_WORKSPACE_ORIGIN;
  if (value === undefined) delete process.env.NEXT_PUBLIC_WORKSPACE_ORIGIN;
  else process.env.NEXT_PUBLIC_WORKSPACE_ORIGIN = value;
  try {
    run();
  } finally {
    if (previous === undefined) delete process.env.NEXT_PUBLIC_WORKSPACE_ORIGIN;
    else process.env.NEXT_PUBLIC_WORKSPACE_ORIGIN = previous;
  }
}

test("workspace origin is unset when the setting is empty", () => {
  withOrigin(undefined, () => assert.equal(workspaceOrigin(), undefined));
  withOrigin("  ", () => assert.equal(workspaceOrigin(), undefined));
});

test("Sign in points at workspace login with the current website URL", () => {
  withOrigin("https://my.staging.pakfactory.com/", () => {
    assert.equal(
      workspaceLoginHref("https://dev.pakfactory.com/products/mailer-box"),
      "https://my.staging.pakfactory.com/login?next=https%3A%2F%2Fdev.pakfactory.com%2Fproducts%2Fmailer-box",
    );
  });
});

test("without a workspace origin, Sign in keeps the website fallback", () => {
  withOrigin(undefined, () => {
    assert.equal(workspaceLoginHref("https://dev.pakfactory.com/"), "/login");
    assert.equal(workspaceAccountHref("/account"), "/account");
  });
});

test("signed-in header Account goes to the workspace when the origin is set", () => {
  withOrigin("https://my.staging.pakfactory.com", () => {
    assert.equal(workspaceAccountHref("/account"), "https://my.staging.pakfactory.com");
  });
});

test("workspace paths use the origin when it is set", () => {
  withOrigin("https://my.staging.pakfactory.com/", () => {
    assert.equal(workspaceHref("/requests", "/account/requests"), "https://my.staging.pakfactory.com/requests");
    assert.equal(
      workspaceHref("/settings/profile", "/account/profile"),
      "https://my.staging.pakfactory.com/settings/profile",
    );
  });
});

test("without a workspace origin, workspace paths keep the website fallback", () => {
  withOrigin(undefined, () => {
    assert.equal(workspaceHref("/requests", "/account/requests"), "/account/requests");
    assert.equal(workspaceHref("/settings/profile", "/account/profile"), "/account/profile");
    assert.equal(workspaceSignUpHref("/sign-up"), "/sign-up");
    assert.equal(workspaceHandoffUrl("/login", "?next=/bookmarks", "http://localhost:3003"), null);
  });
});

test("leftover website auth and account URLs bounce to the workspace", () => {
  withOrigin("http://localhost:3005", () => {
    assert.equal(
      workspaceHandoffUrl("/login", "?next=/bookmarks", "http://localhost:3003"),
      "http://localhost:3005/login?next=http%3A%2F%2Flocalhost%3A3003%2Fbookmarks",
    );
    assert.equal(workspaceHandoffUrl("/sign-up", "", "http://localhost:3003"), "http://localhost:3005/sign-up");
    assert.equal(
      workspaceHandoffUrl("/verify", "?email=buyer%40example.com", "http://localhost:3003"),
      "http://localhost:3005/verify?email=buyer%40example.com",
    );
    assert.equal(workspaceHandoffUrl("/account", "", "http://localhost:3003"), "http://localhost:3005/");
    assert.equal(workspaceHandoffUrl("/account/requests", "", "http://localhost:3003"), "http://localhost:3005/requests");
    assert.equal(
      workspaceHandoffUrl("/account/requests/req_123", "", "http://localhost:3003"),
      "http://localhost:3005/requests/req_123",
    );
    assert.equal(
      workspaceHandoffUrl("/account/profile", "", "http://localhost:3003"),
      "http://localhost:3005/settings/profile",
    );
    assert.equal(workspaceHandoffUrl("/bookmarks", "", "http://localhost:3003"), null);
    assert.equal(workspaceHandoffUrl("/account/", "", "http://localhost:3003"), "http://localhost:3005/");
    assert.equal(
      workspaceHandoffUrl("/forgot-password", "", "http://localhost:3003"),
      "http://localhost:3005/forgot-password",
    );
    assert.equal(
      workspaceHandoffUrl("/reset-password", "?token=abc", "http://localhost:3003"),
      "http://localhost:3005/reset-password?token=abc",
    );
    assert.equal(
      workspaceHandoffUrl("/login", "?next=https://evil.example/", "http://localhost:3003"),
      "http://localhost:3005/login",
    );
    assert.equal(workspaceSignUpHref("/sign-up"), "http://localhost:3005/sign-up");
  });
});
