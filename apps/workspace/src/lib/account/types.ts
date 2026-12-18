/** The company PakFactory linked the buyer to. The buyer never edits it here (PLAT-222). */
export type BuyerCompany = { id: string; name: string; city: string | null };

/** A company at the buyer's verified email domain (PLAT-215). */
export type CompanyMatch = { name: string; city: string | null };

/**
 * Asked during set-up. PakFactory staff approve every one, so the buyer never links themselves
 * (PLAT-215, decided Dec 14, 2026). Approved: `company` is set, and the request no longer matters.
 */
export type CompanyRequest = {
  kind: "join" | "create";
  companyName: string;
  status: "pending" | "declined";
};

/** What the buyer chose. It names no company: a join is matched again on the server, a create uses the form. */
export type CompanyChoice = "join" | "create" | "none";

/** The signed-in buyer's company, as Home and Profile show it. */
export type BuyerAccount = {
  company: BuyerCompany | null;
  companyRequest: CompanyRequest | null;
  /** The buyer pressed "Got it" on the linked banner of this company. */
  linkSeen: boolean;
};

/** Which company banner Home shows. `linked` shows until "Got it"; null shows none. */
export type CompanyNotice = "not-linked" | "pending" | "declined" | "linked" | null;
