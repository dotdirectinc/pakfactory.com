import assert from "node:assert/strict";
import { test } from "node:test";
import { NextRequest } from "next/server";
import { proxy } from "./proxy";

const request = (path: string, cookies: Record<string, string> = {}) =>
  new NextRequest(new URL(path, "https://workspace.example"), {
    headers: { cookie: Object.entries(cookies).map(([k, v]) => `${k}=${v}`).join("; ") },
  });

/** Cookies of a buyer whose access token is still good. */
const live = () => ({ pfws_access: "t", pfws_expires_at: String(Date.now() + 3_600_000) });

test("a page without a session cookie redirects to sign-in, keeping where the buyer was going", () => {
  const response = proxy(request("/settings/profile?tab=1"));
  assert.equal(response.status, 307);
  const location = new URL(response.headers.get("location") ?? "");
  assert.equal(location.pathname, "/login");
  assert.equal(location.searchParams.get("next"), "/settings/profile?tab=1");
});

test("the home page without a session goes to plain /login", () => {
  const location = new URL(proxy(request("/")).headers.get("location") ?? "");
  assert.equal(location.pathname, "/login");
  assert.equal(location.search, "");
});

test("public pages and signed-in pages pass through", () => {
  for (const path of ["/login", "/sign-up", "/verify", "/link-account", "/forgot-password", "/reset-password"]) {
    assert.equal(proxy(request(path)).headers.get("location"), null, path);
  }
  assert.equal(proxy(request("/requests", live())).headers.get("location"), null);
});

test("an expired access token is renewed before the page renders, then returns to that page", () => {
  const expired: Record<string, string>[] = [
    { pfws_refresh: "r" },
    { pfws_refresh: "r", pfws_access: "t" },
    { pfws_refresh: "r", pfws_expires_at: live().pfws_expires_at },
    { pfws_refresh: "r", pfws_access: "t", pfws_expires_at: String(Date.now() + 10_000) },
  ];
  for (const cookies of expired) {
    const location = new URL(proxy(request("/settings/profile?tab=1", cookies)).headers.get("location") ?? "");
    assert.equal(location.pathname, "/auth/refresh");
    assert.equal(location.searchParams.get("next"), "/settings/profile?tab=1");
    assert.equal(proxy(request("/login", cookies)).headers.get("location"), null);
  }
});

test("a form submission with an expired access token is not redirected", () => {
  const post = new NextRequest(new URL("/settings/profile", "https://workspace.example"), {
    method: "POST",
    headers: { cookie: "pfws_refresh=r" },
  });
  assert.equal(proxy(post).headers.get("location"), null);
});

test("a Google failure notice becomes ?google=<code> once, and the cookie is deleted", () => {
  const response = proxy(request("/login", { pfws_google_notice: "account_exists" }));
  assert.equal(response.status, 307);
  assert.equal(new URL(response.headers.get("location") ?? "").searchParams.get("google"), "account_exists");
  const cleared = response.cookies.get("pfws_google_notice");
  assert.equal(cleared?.value, "");
  assert.equal(cleared?.path, "/login");
});

test("a Google failure notice restores next from the return cookie", () => {
  const response = proxy(
    request("/login", { pfws_google_notice: "http_403", pfws_google_return: "/products" }),
  );
  const location = new URL(response.headers.get("location") ?? "");
  assert.equal(location.searchParams.get("google"), "http_403");
  assert.equal(location.searchParams.get("next"), "/products");
  assert.equal(response.cookies.get("pfws_google_return")?.value, "");
  assert.equal(response.cookies.get("pfws_google_return")?.path, "/login");
});

test("the link-account notice goes on to /link-account once, and the cookie is deleted", () => {
  const response = proxy(request("/login", { pfws_google_notice: "link_account" }));
  const location = new URL(response.headers.get("location") ?? "");
  assert.equal(location.pathname, "/link-account");
  assert.equal(location.search, "");
  assert.equal(response.cookies.get("pfws_google_notice")?.value, "");
});

test("a notice that is not a plain code is dropped, not echoed", () => {
  const response = proxy(request("/login", { pfws_google_notice: "%3Cscript%3E" }));
  assert.equal(new URL(response.headers.get("location") ?? "").searchParams.has("google"), false);
});

test("every response carries a new request ID, and pages get the same ID; a browser value is replaced", () => {
  const forged = new NextRequest(new URL("/requests", "https://workspace.example"), {
    headers: { cookie: `pfws_access=t; pfws_expires_at=${Date.now() + 3_600_000}`, "x-request-id": "forged-by-browser-123" },
  });
  const response = proxy(forged);
  const id = response.headers.get("x-request-id");
  assert.match(id ?? "", /^[0-9a-f-]{36}$/);
  assert.equal(response.headers.get("x-middleware-request-x-request-id"), id);
  for (const redirect of [proxy(request("/requests")), proxy(request("/login", { pfws_google_notice: "account_exists" }))]) {
    assert.match(redirect.headers.get("x-request-id") ?? "", /^[0-9a-f-]{36}$/);
  }
  assert.notEqual(proxy(request("/requests", live())).headers.get("x-request-id"), id);
});
