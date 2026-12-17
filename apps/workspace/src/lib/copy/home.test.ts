import assert from "node:assert/strict";
import { test } from "node:test";
import { homeGreeting } from "./home";

test("the greeting uses the first name", () => {
  assert.equal(homeGreeting("Ada"), "Welcome, Ada");
  assert.equal(homeGreeting("  Mary Jane "), "Welcome, Mary Jane");
});

test("the greeting has no name when the profile has none", () => {
  for (const value of [null, undefined, "", "   "]) assert.equal(homeGreeting(value), "Welcome");
});
