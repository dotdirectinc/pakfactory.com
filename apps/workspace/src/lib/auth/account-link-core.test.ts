import assert from "node:assert/strict";
import { test } from "node:test";
import { readAccountLink } from "./account-link-core";

const link = { linkToken: "lt_0123456789abcdef", email: "buyer@example.com", method: "google", next: "/requests" };

test("readAccountLink returns a well-formed link", () => {
  assert.deepEqual(readAccountLink(JSON.stringify(link)), link);
});

test("readAccountLink is null when missing, unparsable or the wrong shape", () => {
  assert.equal(readAccountLink(undefined), null);
  assert.equal(readAccountLink("not json"), null);
  assert.equal(readAccountLink("null"), null);
  assert.equal(readAccountLink(JSON.stringify({ ...link, linkToken: "" })), null);
  assert.equal(readAccountLink(JSON.stringify({ ...link, method: "facebook" })), null);
});

test("readAccountLink keeps the link when the address is unknown", () => {
  assert.equal(readAccountLink(JSON.stringify({ ...link, email: undefined }))?.email, "");
  assert.equal(readAccountLink(JSON.stringify({ ...link, email: "nope" }))?.email, "");
});

test("readAccountLink never returns an off-site next", () => {
  assert.equal(readAccountLink(JSON.stringify({ ...link, next: "//evil.example" }))?.next, "/");
  assert.equal(readAccountLink(JSON.stringify({ ...link, next: undefined }))?.next, "/");
});
