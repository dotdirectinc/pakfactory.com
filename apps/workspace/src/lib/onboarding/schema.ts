import { z } from "zod";
import { firstNameField, lastNameField } from "@/lib/forms/fields";

export const profileSetupSchema = z.object({
  firstName: firstNameField,
  lastName: lastNameField,
  phone: z.string().trim(),
  acceptTerms: z
    .boolean()
    .refine(
      (accepted) => accepted,
      "Accept the terms and privacy policy to continue.",
    ),
});

export type ProfileSetupValues = z.infer<typeof profileSetupSchema>;
