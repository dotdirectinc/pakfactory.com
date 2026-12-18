import { SettingsSection } from "@/components/settings";
import type { BuyerAccount } from "@/lib/account/types";
import { SETTINGS_COPY } from "@/lib/copy/settings";

/** Read-only: PakFactory links the buyer to a company (PLAT-222). No edit, create or search here. */
export function CompanyCard({ company, companyRequest }: Pick<BuyerAccount, "company" | "companyRequest">) {
  const pending = companyRequest?.status === "pending";
  let name: string = SETTINGS_COPY.companyNotLinked;
  let hint: string = SETTINGS_COPY.companyNotLinkedHint;
  if (company) {
    name = company.name;
    hint = SETTINGS_COPY.companyLinkedHint;
  } else if (companyRequest) {
    if (pending) name = companyRequest.companyName;
    hint = pending ? SETTINGS_COPY.companyPendingHint : SETTINGS_COPY.companyDeclinedHint(companyRequest.companyName);
  }
  return (
    <SettingsSection title={SETTINGS_COPY.yourCompanyTitle}>
      <div className="flex flex-col gap-1 p-4 text-sm">
        <p className="font-medium break-words text-foreground">{name}</p>
        {company?.city ? <p className="text-foreground">{company.city}</p> : null}
        <p className="text-muted-foreground">{hint}</p>
      </div>
    </SettingsSection>
  );
}
