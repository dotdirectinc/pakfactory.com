import assert from "node:assert/strict";
import { test } from "node:test";
import type { CustomerMe } from "@/lib/customer-api/client";
import { companyNotice, companyOf, matchAtDomain, workspaceNameOf } from "./rules";

const unlinked: CustomerMe = {
  status: "ONBOARDING_PENDING",
  user: { id: "1", email: "sam@example.com" },
  profile: {
    fullName: "Sam Lee",
    firstName: "Sam",
    lastName: "Lee",
    companyName: null,
    companyWebsite: null,
    phone: null,
    country: null,
    termsVersion: "2026-12",
    termsAcceptedAt: "2026-12-16T00:00:00.000Z",
  },
  organization: null,
  roles: [],
  permissions: [],
};
const linked: CustomerMe = { ...unlinked, status: "ACTIVE", organization: { id: "org-1", name: "Acme Candles" } };

test("not linked: the notice always shows, and the header shows the buyer's name", () => {
  assert.equal(companyOf(unlinked), null);
  assert.equal(companyNotice({ companyRequest: null, company: null, linkSeen: false }), "not-linked");
  assert.equal(companyNotice({ companyRequest: null, company: null, linkSeen: true }), "not-linked");
  assert.equal(workspaceNameOf(unlinked), "Sam Lee");
  assert.equal(workspaceNameOf({ ...unlinked, profile: null }), "sam@example.com");
});

test("linked: the notice shows once, and the header shows the company", () => {
  const company = companyOf(linked);
  assert.ok(company);
  assert.equal(companyNotice({ companyRequest: null, company, linkSeen: false }), "linked");
  assert.equal(companyNotice({ companyRequest: null, company, linkSeen: true }), null);
  assert.equal(workspaceNameOf(linked), "Acme Candles");
});

test("the company follows the organization, whatever the account status says", () => {
  assert.equal(companyOf({ ...linked, status: "ONBOARDING_PENDING" } as CustomerMe)?.name, "Acme Candles");
  assert.equal(companyOf({ ...linked, organization: null } as CustomerMe), null);
});

test("the city is optional, because the API does not return it yet", () => {
  assert.equal(companyOf({ organization: { id: "1", name: "Acme" } })?.city, null);
  assert.equal(companyOf({ organization: { id: "1", name: "Acme", city: " " } })?.city, null);
  assert.equal(companyOf({ organization: { id: "1", name: "Acme", city: "Toronto, ON" } })?.city, "Toronto, ON");
});

test("a company request shows until PakFactory decides, then the company wins", () => {
  const companyRequest = { kind: "create", companyName: "Acme", status: "pending" } as const;
  assert.equal(companyNotice({ company: null, companyRequest, linkSeen: false }), "pending");
  assert.equal(companyNotice({ company: null, companyRequest: { ...companyRequest, status: "declined" }, linkSeen: false }), "declined");
  assert.equal(companyNotice({ company: companyOf(linked), companyRequest, linkSeen: false }), "linked");
});

test("a company matches on the exact email domain only", () => {
  const companies = { "acme.com": { name: "Acme", city: null } };
  assert.equal(matchAtDomain("Sam@ACME.com", companies)?.name, "Acme");
  for (const email of ["sam@sub.acme.com", "sam@notacme.com", "acme.com@gmail.com", "sam@constructor", "", null, undefined]) {
    assert.equal(matchAtDomain(email, companies), null, String(email));
  }
});
