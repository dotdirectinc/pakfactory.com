import assert from "node:assert/strict";
import { test } from "node:test";
import { ApiError } from "@/lib/customer-api/errors";
import { messageFor } from "./messages";

const message = (code: string, status = 400) => messageFor(new ApiError(status, code, "raw API text")).message;

test("section D: a wrong or expired code has one message", () => {
  assert.equal(message("code_invalid"), "That code is not valid or has expired. Request a new one.");
});

test("section D: a WAF limit (403, no code) and Cognito throttling read as too many attempts", () => {
  assert.match(message("http_403", 403), /Too many attempts/);
  assert.match(message("rate_limited", 429), /Too many attempts/);
});

test("section D: a locked account looks like wrong credentials", () => {
  assert.match(message("invalid_credentials", 401), /don't match/);
});

test("an email that belongs to another PakFactory user gets a contact-us message", () => {
  assert.match(message("account_exists", 409), /Contact us/);
});

test("an expired or locked account link says to start over", () => {
  assert.match(message("link_expired", 410), /expired.*start over/);
  assert.match(message("link_locked", 423), /wrong codes.*start over/);
});

test("unknown codes get a generic message, never the API's own text", () => {
  const text = message("something_new", 500);
  assert.equal(text, "Something went wrong on our side. Try again in a moment.");
  assert.doesNotMatch(text, /raw API text/);
});

test("non-API errors are not swallowed", () => {
  assert.throws(() => messageFor(new Error("bug")), /bug/);
});
