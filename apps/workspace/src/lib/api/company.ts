import "server-only";
import type { CompanyMatch, CompanyRequest } from "@/lib/account/types";
import { matchAtDomain } from "@/lib/account/rules";
import { loadMe } from "@/lib/auth/session";

/**
 * Typed Organization API seam (PLAT-215: not built yet). MOCK, in local development only
 * (`isCompanyStepEnabled`): requests live in memory per buyer and reset when the server restarts.
 * When the API exists, replace the bodies, keep the signatures, and remove the switch.
 * PakFactory staff approve every request (PLAT-248); nothing here links the buyer.
 */

/** Example companies by email domain. Any other domain has no match. */
const MOCK_COMPANIES: Readonly<Record<string, CompanyMatch>> = {
  "pakfactory.com": { name: "Example Packaging Co.", city: null },
  "example.org": { name: "Example Candle Co.", city: "Toronto, ON" },
};

const globalForMockRequests = globalThis as unknown as {
  __pfWorkspaceMockCompanyRequests?: Map<string, CompanyRequest>;
};
const requests = () => (globalForMockRequests.__pfWorkspaceMockCompanyRequests ??= new Map());

/** The set-up form asks for a company only where something can answer. */
export function isCompanyStepEnabled(): boolean {
  return process.env.NODE_ENV === "development";
}

/** The company at the buyer's verified email domain. The server reads the email from the session. */
export async function findCompanyMatch(): Promise<CompanyMatch | null> {
  if (!isCompanyStepEnabled()) return null;
  return matchAtDomain((await loadMe()).user?.email, MOCK_COMPANIES);
}

export async function getCompanyRequest(): Promise<CompanyRequest | null> {
  if (!isCompanyStepEnabled()) return null;
  const id = (await loadMe()).user?.id;
  return (id && requests().get(id)) || null;
}

export async function requestToJoinCompany(): Promise<void> {
  // Matched again here, so that the browser cannot name a company to join.
  const match = await findCompanyMatch();
  if (match) await save({ kind: "join", companyName: match.name, status: "pending" });
}

export async function requestToCreateCompany(name: string): Promise<void> {
  await save({ kind: "create", companyName: name, status: "pending" });
}

async function save(request: CompanyRequest): Promise<void> {
  const id = (await loadMe()).user?.id;
  if (id && isCompanyStepEnabled()) requests().set(id, request);
}
