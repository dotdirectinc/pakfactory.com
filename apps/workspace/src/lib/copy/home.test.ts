import assert from "node:assert/strict";
import { test } from "node:test";
import { HOME_COPY, homeGreeting } from "./home";

test("the greeting uses the first name", () => {
  assert.equal(homeGreeting("Ada"), "Welcome, Ada");
  assert.equal(homeGreeting("  Mary Jane "), "Welcome, Mary Jane");
});

test("the greeting has no name when the profile has none", () => {
  for (const value of [null, undefined, "", "   "]) assert.equal(homeGreeting(value), "Welcome");
});

test("the linked banner ends with one full stop", () => {
  assert.equal(HOME_COPY.linkedTitle("Acme"), "You’re part of Acme.");
  assert.equal(HOME_COPY.linkedTitle("Acme Co."), "You’re part of Acme Co.");
});
