import type { BuyerAccount, BuyerCompany, CompanyMatch, CompanyNotice } from "@/lib/account/types";
import type { CustomerMe } from "@/lib/customer-api/client";

/** The company comes from `organization` only, whatever the account status says. */
export function companyOf(me: Pick<CustomerMe, "organization">): BuyerCompany | null {
  if (!me.organization) return null;
  const { id, name, city } = me.organization;
  return { id, name, city: city?.trim() || null };
}

export function companyNotice({ company, companyRequest, linkSeen }: BuyerAccount): CompanyNotice {
  if (!company) return companyRequest?.status ?? "not-linked";
  return linkSeen ? null : "linked";
}

/** The sidebar header: the company, or the buyer's own name until PakFactory links one (PLAT-221). */
export function workspaceNameOf(me: Pick<CustomerMe, "organization" | "profile" | "user">): string {
  return companyOf(me)?.name ?? (me.profile?.fullName.trim() || me.user?.email || "PakFactory");
}

/** The company at an email address's domain. Exact domain only: `sub.acme.com` is not `acme.com`. */
export function matchAtDomain(
  email: string | null | undefined,
  companies: Readonly<Record<string, CompanyMatch>>,
): CompanyMatch | null {
  const domain = email?.split("@").at(-1)?.trim().toLowerCase() ?? "";
  return Object.hasOwn(companies, domain) ? (companies[domain] ?? null) : null;
}
