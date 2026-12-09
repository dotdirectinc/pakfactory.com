import { z } from "zod";

export const profileContactSchema = z.object({
  name: z.string().trim().min(1, "Add your name"),
  email: z.string().trim().email("Enter a valid email address"),
  phone: z.string(),
  // Optional: the company is asked with the first request (ADR-0016.5 A5.6). Empty clears it.
  company: z.string().trim(),
  industry: z.string(),
});

export type ProfileContactValues = z.infer<typeof profileContactSchema>;

export const profileAddressSchema = z.object({
  line1: z.string().trim().min(1, "Add a street address"),
  line2: z.string(),
  city: z.string().trim().min(1, "Add a city"),
  region: z.string().trim().min(1, "Add a state or province"),
  postalCode: z.string().trim().min(1, "Add a postal code"),
  country: z.string().trim().min(1, "Add a country"),
});

export type ProfileAddressValues = z.infer<typeof profileAddressSchema>;
