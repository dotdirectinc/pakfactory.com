import assert from "node:assert/strict";
import { test } from "node:test";
import { hrefAfterSignIn, isAllowedWebsiteReturn, loginGoogleHref, safeNext, WORKSPACE_ROUTES } from "./routes";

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

test("safeNext accepts an absolute URL on an allowed website host", () => {
  const previous = process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
  process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = "dev.pakfactory.com";
  try {
    assert.equal(
      safeNext("https://dev.pakfactory.com/products/mailer-box"),
      "https://dev.pakfactory.com/products/mailer-box",
    );
    assert.equal(
      safeNext("https://dev.pakfactory.com/request/general?step=2"),
      "https://dev.pakfactory.com/request/general?step=2",
    );
    assert.equal(isAllowedWebsiteReturn("https://dev.pakfactory.com/"), true);
  } finally {
    if (previous === undefined) delete process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
    else process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = previous;
  }
});

test("safeNext refuses a host outside the allow-list, http, and credential URLs", () => {
  const previous = process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
  process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = "dev.pakfactory.com";
  try {
    for (const value of [
      "https://evil.example/phish",
      "https://staging.pakfactory.com/",
      "http://dev.pakfactory.com/products",
      "https://user:pass@dev.pakfactory.com/",
      "https://dev.pakfactory.com.evil.example/",
    ]) {
      assert.equal(safeNext(value), WORKSPACE_ROUTES.home, JSON.stringify(value));
    }
  } finally {
    if (previous === undefined) delete process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
    else process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = previous;
  }
});

test("with no allow-list, absolute URLs stay refused", () => {
  const previous = process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
  delete process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
  try {
    assert.equal(safeNext("https://dev.pakfactory.com/products"), WORKSPACE_ROUTES.home);
  } finally {
    if (previous === undefined) delete process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
    else process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = previous;
  }
});

test("loginGoogleHref keeps an allowed return URL", () => {
  const previous = process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
  process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = "localhost";
  try {
    assert.equal(loginGoogleHref("http_403"), "/login?google=http_403");
    assert.equal(
      loginGoogleHref("http_403", "http://localhost:3003/"),
      "/login?google=http_403&next=http%3A%2F%2Flocalhost%3A3003%2F",
    );
    assert.equal(loginGoogleHref("http_403", "https://evil.example/"), "/login?google=http_403");
  } finally {
    if (previous === undefined) delete process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
    else process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = previous;
  }
});

test("hrefAfterSignIn sends a website return through /auth/continue", () => {
  const previous = process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
  process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = "localhost";
  try {
    assert.equal(
      hrefAfterSignIn("http://localhost:3003/products"),
      "/auth/continue?next=http%3A%2F%2Flocalhost%3A3003%2Fproducts",
    );
    assert.equal(hrefAfterSignIn("/requests"), "/requests");
    assert.equal(hrefAfterSignIn("/"), "/");
  } finally {
    if (previous === undefined) delete process.env.WORKSPACE_ALLOWED_RETURN_HOSTS;
    else process.env.WORKSPACE_ALLOWED_RETURN_HOSTS = previous;
  }
});
