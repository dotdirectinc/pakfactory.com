import assert from "node:assert/strict";
import { test } from "node:test";
import { initialProfileSetupValues, profileSetupSchema } from "./schema";

const values = { firstName: "Sam", lastName: "Lee", companyName: "Lee Candles", noCompany: false, acceptTerms: true };
const errorsOf = (change: Partial<typeof values>) =>
  profileSetupSchema.safeParse({ ...values, ...change }).error?.issues.map(({ path }) => path[0]) ?? [];

test("a company name is needed, unless the buyer has no company", () => {
  assert.deepEqual(errorsOf({}), []);
  assert.deepEqual(errorsOf({ companyName: "  " }), ["companyName"]);
  assert.deepEqual(errorsOf({ companyName: "", noCompany: true }), []);
});

test("every error shows at once", () => {
  assert.deepEqual(errorsOf({ firstName: "", companyName: "", acceptTerms: false }).sort(), ["acceptTerms", "companyName", "firstName"]);
});

test("prefills first name, last name, and company name from /customer/me", () => {
  assert.deepEqual(
    initialProfileSetupValues(
      {
        profile: { firstName: " Richard ", lastName: " Chang ", companyName: "Acme Co." },
        organization: null,
      },
      { askCompany: true },
    ),
    {
      firstName: "Richard",
      lastName: "Chang",
      companyName: "Acme Co.",
      noCompany: false,
      acceptTerms: false,
    },
  );
});

test("leaves company empty when null and respects saved no-company preference", () => {
  assert.deepEqual(
    initialProfileSetupValues(
      {
        profile: { firstName: "Richard", lastName: "Chang", companyName: null },
        organization: null,
      },
      { askCompany: true, noCompanySaved: true },
    ),
    {
      firstName: "Richard",
      lastName: "Chang",
      companyName: "",
      noCompany: true,
      acceptTerms: false,
    },
  );

  assert.equal(
    initialProfileSetupValues(
      {
        profile: { firstName: "Richard", lastName: "Chang", companyName: null },
        organization: { name: "PakFactory" },
      },
      { askCompany: true, noCompanySaved: true },
    ).noCompany,
    false,
  );
});

test("forces noCompany when the company step is disabled", () => {
  assert.equal(
    initialProfileSetupValues({ profile: null, organization: null }, { askCompany: false, noCompanySaved: false })
      .noCompany,
    true,
  );
});
