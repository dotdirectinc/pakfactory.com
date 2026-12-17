import "server-only";
import { cookies } from "next/headers";
import { companyOf } from "@/lib/account/rules";
import type { BuyerAccount } from "@/lib/account/types";
import { loadMe } from "@/lib/auth/session";
import type { CustomerMe } from "@/lib/customer-api/client";

/**
 * Typed Account API seam (PLAT-221, PLAT-222). The company is live: it comes from
 * `GET /customer/me`. "Got it" has no endpoint, so a cookie remembers it: the banner returns on
 * another device. When the API stores it, replace the two cookie calls and keep the signatures.
 */
const COMPANY_SEEN = "pfws_company_seen";
const ONE_YEAR = 365 * 24 * 60 * 60;

/** Per buyer and company, so a shared browser or a new company shows the banner again. */
const seenKey = (me: CustomerMe, companyId: string) => `${me.user?.id ?? ""}:${companyId}`;

export async function getAccount(): Promise<BuyerAccount> {
  const me = await loadMe();
  const company = companyOf(me);
  const seen = (await cookies()).get(COMPANY_SEEN)?.value;
  return { company, linkSeen: company !== null && seen === seenKey(me, company.id) };
}

/** "Got it" on the linked banner. The company comes from the session, never from the browser. */
export async function markCompanyLinkSeen(): Promise<void> {
  const me = await loadMe();
  const company = companyOf(me);
  if (!company) return;
  (await cookies()).set(COMPANY_SEEN, seenKey(me, company.id), {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: ONE_YEAR,
  });
}
