import assert from "node:assert/strict";
import { test } from "node:test";
import { isWorkspaceNavActive, PRIMARY_NAV_ITEMS } from "./workspace-nav";

const active = (pathname: string) =>
  PRIMARY_NAV_ITEMS.filter((item) => isWorkspaceNavActive(pathname, item.href)).map((item) => item.label);

test("Home is highlighted only on Home", () => {
  assert.deepEqual(active("/"), ["Home"]);
  assert.deepEqual(active("/requests"), ["Requests"]);
  assert.deepEqual(active("/requests/123"), ["Requests"]);
  assert.deepEqual(active("/settings/profile"), []);
});
