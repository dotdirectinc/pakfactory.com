/** The company PakFactory linked the buyer to. The buyer never edits it here (PLAT-222). */
export type BuyerCompany = { id: string; name: string; city: string | null };

/** The signed-in buyer's company, as Home and Profile show it. */
export type BuyerAccount = {
  company: BuyerCompany | null;
  /** The buyer pressed "Got it" on the linked banner of this company. */
  linkSeen: boolean;
};

/** Which company banner Home shows. `linked` shows until "Got it"; null shows none. */
export type CompanyNotice = "not-linked" | "linked" | null;
