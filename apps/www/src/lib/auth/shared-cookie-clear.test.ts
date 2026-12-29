import assert from "node:assert/strict";
import { test } from "node:test";
// Next's own cookie store, as `cookies()` uses it: one Set-Cookie per name.
import { ResponseCookies } from "next/dist/compiled/@edge-runtime/cookies";
import { clearSharedWorkspaceCookieWrites } from "./shared-cookie-clear";

const SHARED = ["pfws_access", "pfws_expires_at", "pfws_signed_in"];

function setCookieHeaders(env: Record<string, string>): string[] {
  const headers = new Headers();
  clearSharedWorkspaceCookieWrites(new ResponseCookies(headers), env);
  return headers.getSetCookie();
}

test("sign-out expires each shared cookie on the parent domain", () => {
  const sent = setCookieHeaders({ NODE_ENV: "production", WORKSPACE_COOKIE_DOMAIN: ".pakfactory.com" });
  assert.equal(sent.length, SHARED.length);
  for (const name of SHARED) {
    const line = sent.find((value) => value.startsWith(`${name}=;`));
    assert.ok(line, `${name} is expired`);
    assert.match(line, /Domain=\.pakfactory\.com/i);
    assert.match(line, /Max-Age=0/i);
    assert.match(line, /Path=\//);
  }
});

test("the readable flag stays readable; token cookies stay HttpOnly", () => {
  const sent = setCookieHeaders({ WORKSPACE_COOKIE_DOMAIN: ".pakfactory.com" });
  assert.doesNotMatch(sent.find((v) => v.startsWith("pfws_signed_in="))!, /HttpOnly/i);
  assert.match(sent.find((v) => v.startsWith("pfws_access="))!, /HttpOnly/i);
});

test("without a cookie domain the cookies are expired on the host", () => {
  const sent = setCookieHeaders({});
  assert.equal(sent.length, SHARED.length);
  for (const line of sent) assert.doesNotMatch(line, /Domain=/i);
});
