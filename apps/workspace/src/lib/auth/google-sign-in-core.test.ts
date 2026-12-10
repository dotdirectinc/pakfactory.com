import assert from "node:assert/strict";
import { test } from "node:test";
import { GOOGLE_SIGN_IN_ERRORS } from "@/lib/copy/auth";
import { callbackFailure, cognitoLogoutUrl, isCognitoLogout, noticeCode, readGoogleFlow } from "./google-sign-in-core";

const AUTHORIZE =
  "https://pakfactory-dev-customer.auth.us-east-1.amazoncognito.com/oauth2/authorize?client_id=abc123&response_type=code&identity_provider=Google";
const CALLBACK = "https://pakfactory-com-workspace.vercel.app/auth/callback";
const LOGOUT =
  "https://pakfactory-dev-customer.auth.us-east-1.amazoncognito.com/logout?client_id=abc123&logout_uri=https%3A%2F%2Fpakfactory-com-workspace.vercel.app%2Flogin";

const flow = (extra: Record<string, unknown> = {}) =>
  JSON.stringify({ state: "s-123", verifier: "v", redirectUri: CALLBACK, next: "/requests", logout: LOGOUT, ...extra });

test("cognitoLogoutUrl uses the authorize URL's domain and client id, and returns to /login", () => {
  assert.equal(cognitoLogoutUrl(AUTHORIZE, CALLBACK), LOGOUT);
  assert.equal(
    cognitoLogoutUrl(AUTHORIZE, "http://localhost:3003/auth/callback"),
    "https://pakfactory-dev-customer.auth.us-east-1.amazoncognito.com/logout?client_id=abc123&logout_uri=http%3A%2F%2Flocalhost%3A3003%2Flogin",
  );
});

test("cognitoLogoutUrl skips other URL shapes", () => {
  assert.equal(cognitoLogoutUrl("http://cognito.example/oauth2/authorize?client_id=a", CALLBACK), null);
  assert.equal(cognitoLogoutUrl("https://cognito.example/somewhere?client_id=a", CALLBACK), null);
  assert.equal(cognitoLogoutUrl("https://cognito.example/oauth2/authorize", CALLBACK), null);
  assert.equal(cognitoLogoutUrl("not a url", CALLBACK), null);
});

test("isCognitoLogout only accepts https /logout with a client id", () => {
  assert.equal(isCognitoLogout(LOGOUT), true);
  assert.equal(isCognitoLogout("https://evil.example/elsewhere?client_id=x"), false);
  assert.equal(isCognitoLogout("http://cognito.example/logout?client_id=x"), false);
  assert.equal(isCognitoLogout("/logout?client_id=x"), false);
});

test("readGoogleFlow returns the flow when state matches", () => {
  const { pending, logout } = readGoogleFlow(flow(), "s-123");
  assert.equal(pending?.verifier, "v");
  assert.equal(logout, LOGOUT);
});

test("readGoogleFlow rejects a different or missing state but keeps the logout URL", () => {
  assert.deepEqual(readGoogleFlow(flow(), "s-124"), { pending: null, logout: LOGOUT });
  assert.deepEqual(readGoogleFlow(flow(), "s-12"), { pending: null, logout: LOGOUT });
  assert.deepEqual(readGoogleFlow(flow(), null), { pending: null, logout: LOGOUT });
});

test("readGoogleFlow with nothing stored, or a damaged cookie, has nothing to log out", () => {
  assert.deepEqual(readGoogleFlow(undefined, "s-123"), { pending: null, logout: null });
  assert.deepEqual(readGoogleFlow("{not json", "s-123"), { pending: null, logout: null });
  assert.deepEqual(readGoogleFlow("null", "s-123"), { pending: null, logout: null });
});

test("readGoogleFlow ignores a logout URL of another shape", () => {
  assert.equal(readGoogleFlow(flow({ logout: "https://evil.example/x" }), "s-123").logout, null);
});

test("callbackFailure: cancel at Google, other Cognito errors, state, code", () => {
  assert.equal(callbackFailure({ error: "access_denied", statePassed: true, code: null }), "cancelled");
  assert.equal(callbackFailure({ error: "invalid_request", statePassed: true, code: "c" }), "oauth_failed");
  assert.equal(callbackFailure({ error: null, statePassed: false, code: "c" }), "state_mismatch");
  assert.equal(callbackFailure({ error: null, statePassed: true, code: null }), "oauth_failed");
  assert.equal(callbackFailure({ error: null, statePassed: true, code: "c" }), null);
});

test("noticeCode only passes plain codes into ?google=", () => {
  assert.equal(noticeCode("account_exists"), "account_exists");
  assert.equal(noticeCode("http_403"), "http_403");
  assert.equal(noticeCode("<b>x</b>"), null);
  assert.equal(noticeCode(""), null);
  assert.equal(noticeCode(undefined), null);
});

test("the sign-in page has a message for every callback reason with specific advice", () => {
  for (const code of ["cancelled", "state_mismatch", "account_exists", "rate_limited", "http_403"]) {
    assert.ok(GOOGLE_SIGN_IN_ERRORS[code], code);
  }
  assert.match(GOOGLE_SIGN_IN_ERRORS.account_exists ?? "", /link Google in Settings/);
});
