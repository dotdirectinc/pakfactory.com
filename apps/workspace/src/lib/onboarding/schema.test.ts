import assert from "node:assert/strict";
import { test } from "node:test";
import { initialProfileSetupValues, profileSetupSchema } from "./schema";

const values = { firstName: "Sam", lastName: "Lee", phone: "", companyName: "Lee Candles", noCompany: false, acceptTerms: true };
const errorsOf = (change: Partial<typeof values>) =>
  profileSetupSchema.safeParse({ ...values, ...change }).error?.issues.map(({ path }) => path[0]) ?? [];

test("a company name is needed, unless the buyer has no company", () => {
  assert.deepEqual(errorsOf({}), []);
  assert.deepEqual(errorsOf({ companyName: "  " }), ["companyName"]);
  assert.deepEqual(errorsOf({ companyName: "", noCompany: true }), []);
});

test("phone is optional, up to 30 characters", () => {
  assert.deepEqual(errorsOf({ phone: "" }), []);
  assert.deepEqual(errorsOf({ phone: "+1 416 555 0100" }), []);
  assert.deepEqual(errorsOf({ phone: "1".repeat(31) }), ["phone"]);
});

test("every error shows at once", () => {
  assert.deepEqual(errorsOf({ firstName: "", companyName: "", acceptTerms: false }).sort(), ["acceptTerms", "companyName", "firstName"]);
});

test("prefills first name, last name, phone and company name from /customer/me", () => {
  assert.deepEqual(
    initialProfileSetupValues(
      {
        profile: { firstName: " Richard ", lastName: " Chang ", phone: " 416-555-0100 ", companyName: "Acme Co." },
        organization: null,
      },
      { askCompany: true },
    ),
    {
      firstName: "Richard",
      lastName: "Chang",
      phone: "416-555-0100",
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
      phone: "",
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
