import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError, apiErrorFrom, isRefreshRejected, pendingLinkFrom, pickClientIp } from "./errors";

const TOKEN = "lt_0123456789abcdefABCDEF";

test("pendingLinkFrom reads the link token on account_exists", () => {
  const error = apiErrorFrom(409, { code: "account_exists", linkToken: TOKEN, linkable: true });
  assert.deepEqual(pendingLinkFrom(error), { linkToken: TOKEN, linkable: true });
});

test("pendingLinkFrom keeps linkable false, and defaults it to true", () => {
  assert.equal(pendingLinkFrom(apiErrorFrom(409, { code: "account_exists", linkToken: TOKEN, linkable: false }))?.linkable, false);
  assert.equal(pendingLinkFrom(apiErrorFrom(409, { code: "account_exists", linkToken: TOKEN }))?.linkable, true);
});

test("pendingLinkFrom is null without a usable token or for another code", () => {
  assert.equal(pendingLinkFrom(apiErrorFrom(409, { code: "account_exists" })), null);
  assert.equal(pendingLinkFrom(apiErrorFrom(409, { code: "account_exists", linkToken: "short" })), null);
  assert.equal(pendingLinkFrom(apiErrorFrom(409, { code: "account_exists", linkToken: `${TOKEN} x` })), null);
  assert.equal(pendingLinkFrom(apiErrorFrom(400, { code: "code_invalid", linkToken: TOKEN })), null);
  assert.equal(pendingLinkFrom(new Error("account_exists")), null);
});

test("apiErrorFrom reads code, then reason, then error", () => {
  assert.equal(apiErrorFrom(400, { code: "code_invalid", message: "x" }).code, "code_invalid");
  assert.equal(apiErrorFrom(409, { reason: "EMAIL_MISMATCH" }).code, "EMAIL_MISMATCH");
  assert.equal(apiErrorFrom(401, { error: "invalid_credentials" }).code, "invalid_credentials");
});

test("apiErrorFrom keeps the status and the API message", () => {
  const error = apiErrorFrom(429, { code: "rate_limited", message: "Slow down." });
  assert.equal(error.status, 429);
  assert.equal(error.message, "Slow down.");
});

test("a WAF 403 with no JSON code becomes http_403 (section D)", () => {
  const error = apiErrorFrom(403, undefined);
  assert.equal(error.code, "http_403");
  assert.equal(error.message, "Request failed (403).");
});

test("pickClientIp takes the first x-forwarded-for entry", () => {
  assert.equal(pickClientIp("203.0.113.7, 10.0.0.1", "198.51.100.1"), "203.0.113.7");
});

test("pickClientIp falls back to x-real-ip", () => {
  assert.equal(pickClientIp(null, "198.51.100.1"), "198.51.100.1");
  assert.equal(pickClientIp("", " 198.51.100.1 "), "198.51.100.1");
});

test("pickClientIp accepts IPv6 and unwraps IPv4-mapped addresses", () => {
  assert.equal(pickClientIp("2001:db8::1", null), "2001:db8::1");
  assert.equal(pickClientIp("::ffff:203.0.113.7", null), "203.0.113.7");
});

test("pickClientIp never sends anything but one plain address", () => {
  assert.equal(pickClientIp("unknown", null), "127.0.0.1");
  assert.equal(pickClientIp("203.0.113.7:443", null), "127.0.0.1");
  assert.equal(pickClientIp("<script>", null), "127.0.0.1");
  assert.equal(pickClientIp(null, null), "127.0.0.1");
});

test("only a refused refresh token ends the session, not a temporary failure", () => {
  assert.equal(isRefreshRejected(new ApiError(401, "refresh_invalid", "x")), true);
  assert.equal(isRefreshRejected(new ApiError(400, "http_400", "x")), true);
  for (const status of [403, 429, 500, 503]) assert.equal(isRefreshRejected(new ApiError(status, `http_${status}`, "x")), false);
  assert.equal(isRefreshRejected(new TypeError("fetch failed")), false);
});
