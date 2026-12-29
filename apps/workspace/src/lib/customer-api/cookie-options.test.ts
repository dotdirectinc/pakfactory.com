import assert from "node:assert/strict";
import { test } from "node:test";
// Next's own cookie store, as `cookies()` uses it: one Set-Cookie per name.
import { ResponseCookies } from "next/dist/compiled/@edge-runtime/cookies";
import {
  ACCESS,
  REFRESH,
  SESSION_COOKIE_NAMES,
  SHARED_COOKIE_NAMES,
  SIGNED_IN_FLAG,
  clearCookieOptions,
  clearSessionCookies,
  cookieDomain,
  hostCookieOptions,
  sharedCookieOptions,
  signedInFlagOptions,
} from "./cookie-options";

test("cookie domain is unset when the setting is empty", () => {
  assert.equal(cookieDomain({}), undefined);
  assert.equal(cookieDomain({ WORKSPACE_COOKIE_DOMAIN: "  " }), undefined);
});

test("shared access cookies take the parent domain; refresh stays host-only", () => {
  const env = { NODE_ENV: "production", WORKSPACE_COOKIE_DOMAIN: ".pakfactory.com" };
  assert.equal(sharedCookieOptions(60, env).domain, ".pakfactory.com");
  assert.equal(sharedCookieOptions(60, env).httpOnly, true);
  assert.equal(sharedCookieOptions(60, env).secure, true);
  assert.equal(sharedCookieOptions(60, env).sameSite, "lax");
  assert.equal("domain" in hostCookieOptions(60, env), false);
  assert.equal(signedInFlagOptions(60, env).httpOnly, false);
  assert.equal(signedInFlagOptions(60, env).domain, ".pakfactory.com");
});

test("clearing a shared cookie uses the same parent domain", () => {
  const env = { WORKSPACE_COOKIE_DOMAIN: ".pakfactory.com" };
  assert.deepEqual(clearCookieOptions(ACCESS, env), {
    path: "/",
    maxAge: 0,
    domain: ".pakfactory.com",
  });
  assert.deepEqual(clearCookieOptions(SIGNED_IN_FLAG, env), {
    path: "/",
    maxAge: 0,
    domain: ".pakfactory.com",
  });
  assert.deepEqual(clearCookieOptions(REFRESH, env), { path: "/", maxAge: 0 });
});

test("without a domain setting, shared cookies stay host-only", () => {
  const env = { NODE_ENV: "development" };
  assert.equal("domain" in sharedCookieOptions(60, env), false);
  assert.equal(sharedCookieOptions(60, env).secure, false);
});

function clearHeaders(env: Record<string, string>): string[] {
  const headers = new Headers();
  clearSessionCookies(new ResponseCookies(headers), env);
  return headers.getSetCookie();
}

test("sign-out expires shared cookies on the parent domain and the rest on the host", () => {
  const sent = clearHeaders({ NODE_ENV: "production", WORKSPACE_COOKIE_DOMAIN: ".pakfactory.com" });
  assert.equal(sent.length, SESSION_COOKIE_NAMES.length);
  for (const name of SESSION_COOKIE_NAMES) {
    const line = sent.find((value) => value.startsWith(`${name}=;`));
    assert.ok(line, `${name} is expired`);
    assert.match(line, /Max-Age=0/i);
    if ((SHARED_COOKIE_NAMES as readonly string[]).includes(name)) assert.match(line, /Domain=\.pakfactory\.com/i);
    else assert.doesNotMatch(line, /Domain=/i);
  }
});

test("sign-out keeps the signed-in flag readable", () => {
  const sent = clearHeaders({ WORKSPACE_COOKIE_DOMAIN: ".pakfactory.com" });
  assert.doesNotMatch(sent.find((v) => v.startsWith(`${SIGNED_IN_FLAG}=`))!, /HttpOnly/i);
  assert.match(sent.find((v) => v.startsWith(`${ACCESS}=`))!, /HttpOnly/i);
});
