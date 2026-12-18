import { z } from "zod";
import { firstNameField, lastNameField } from "@/lib/forms/fields";

export const profileSetupSchema = z
  .object({
    firstName: firstNameField,
    lastName: lastNameField,
    /** Optional (PRD REG-D17): empty is saved as no phone. */
    phone: z.string().trim().max(30, "Phone must be 30 characters or fewer"),
    companyName: z.string().trim().max(200, "Company name must be 200 characters or fewer"),
    noCompany: z.boolean(),
    acceptTerms: z
      .boolean()
      .refine(
        (accepted) => accepted,
        "Accept the terms and privacy policy to continue.",
      ),
  })
  .refine(({ companyName, noCompany }) => noCompany || companyName !== "", {
    path: ["companyName"],
    message: "Add your company name, or tick “I don’t have a company”",
    // Runs with the other checks, so that all errors show at once.
    when: () => true,
  });

export type ProfileSetupValues = z.infer<typeof profileSetupSchema>;

type PrefillSource = {
  profile?: {
    firstName?: string | null;
    lastName?: string | null;
    phone?: string | null;
    companyName?: string | null;
  } | null;
  organization?: { name: string } | null;
};

/**
 * Prefills the set-up form from `/customer/me` when values already exist, leaving null company
 * empty. `noCompanySaved` remembers the buyer's tick until the API stores it.
 */
export function initialProfileSetupValues(
  me: PrefillSource,
  options: { askCompany: boolean; noCompanySaved?: boolean },
): ProfileSetupValues {
  const companyName = (me.organization?.name ?? me.profile?.companyName)?.trim() ?? "";
  return {
    firstName: me.profile?.firstName?.trim() ?? "",
    lastName: me.profile?.lastName?.trim() ?? "",
    phone: me.profile?.phone?.trim() ?? "",
    companyName,
    noCompany: !options.askCompany || (companyName === "" && Boolean(options.noCompanySaved)),
    acceptTerms: false,
  };
}
