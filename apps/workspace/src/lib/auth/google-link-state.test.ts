import assert from "node:assert/strict";
import { test } from "node:test";
import { googleSignInMethod } from "./google-link-state";

test("a password account with Google linked can unlink", () => {
  assert.equal(googleSignInMethod({ linked: true, linkable: true }), "linked");
});

test("an account created with Google is google-only: no password, so no Unlink", () => {
  assert.equal(googleSignInMethod({ linked: true, linkable: false }), "google-only");
});

test("a password account without Google can link", () => {
  assert.equal(googleSignInMethod({ linked: false, linkable: true }), "not-linked");
});

test("an account that can neither link nor unlink shows no action", () => {
  assert.equal(googleSignInMethod({ linked: false, linkable: false }), "not-linkable");
});
