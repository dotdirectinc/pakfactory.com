import { SettingsSection } from "@/components/settings/settings-section";
import type { BuyerCompany } from "@/lib/account/types";
import { SETTINGS_COPY } from "@/lib/copy/settings";

/** Read-only: PakFactory links the buyer to a company (PLAT-222). No edit, create or search here. */
export function CompanyCard({ company }: { company: BuyerCompany | null }) {
  return (
    <SettingsSection title={SETTINGS_COPY.yourCompanyTitle}>
      <div className="flex flex-col gap-1 p-4 text-sm">
        <p className="font-medium break-words text-foreground">{company?.name ?? SETTINGS_COPY.companyNotLinked}</p>
        {company?.city ? <p className="text-foreground">{company.city}</p> : null}
        <p className="text-muted-foreground">
          {company ? SETTINGS_COPY.companyLinkedHint : SETTINGS_COPY.companyNotLinkedHint}
        </p>
      </div>
    </SettingsSection>
  );
}
