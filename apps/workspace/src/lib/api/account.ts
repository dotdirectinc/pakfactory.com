import "server-only";
import { cookies } from "next/headers";
import { companyLinkSeenKey, companyOf, linkSeenFrom } from "@/lib/account/rules";
import type { BuyerAccount } from "@/lib/account/types";
import { getCompanyRequest } from "@/lib/api/company";
import { accessToken, loadMe } from "@/lib/auth/session";
import { customerApi } from "@/lib/customer-api/client";

/**
 * Typed Account API seam (PLAT-221, PLAT-222). The company is live: it comes from
 * `GET /customer/me`. "Got it" is saved by the API when `/customer/me` returns `preferences`
 * (PLAT-307), so it holds on every device; until then a cookie remembers it in this browser.
 */
const COMPANY_SEEN = "pfws_company_seen";
const NO_COMPANY = "pfws_no_company";
const ONE_YEAR = 365 * 24 * 60 * 60;

export async function getAccount(): Promise<BuyerAccount> {
  const me = await loadMe();
  const company = companyOf(me);
  return {
    company,
    companyRequest: company ? null : await getCompanyRequest(),
    linkSeen: linkSeenFrom(me, (await cookies()).get(COMPANY_SEEN)?.value),
  };
}

/** "Got it" on the linked banner. The company comes from the session, never from the browser. */
export async function markCompanyLinkSeen(): Promise<void> {
  const me = await loadMe();
  const company = companyOf(me);
  if (!company) return;
  if (me.preferences) {
    await customerApi("PUT", "/customer/preferences", {
      accessToken: await accessToken(),
      body: { companyLinkSeenOrganizationId: company.id },
    });
    return;
  }
  (await cookies()).set(COMPANY_SEEN, companyLinkSeenKey(me, company.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
}

/**
 * Whether the buyer ticked "I don't have a company" during set-up. Stored in a per-buyer cookie
 * until `/customer/me` carries this flag.
 */
export async function getNoCompanyPreference(): Promise<boolean> {
  const me = await loadMe();
  const userId = me.user?.id;
  if (!userId || companyOf(me)) return false;
  return (await cookies()).get(NO_COMPANY)?.value === userId;
}

export async function setNoCompanyPreference(noCompany: boolean): Promise<void> {
  const userId = (await loadMe()).user?.id;
  const store = await cookies();
  if (!noCompany || !userId) {
    store.delete(NO_COMPANY);
    return;
  }
  store.set(NO_COMPANY, userId, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
}
