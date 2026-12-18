export const ONBOARDING_COPY = {
  /** Owner's wording, 2026-12-14 (PLAT-231). */
  title: "Finish setting up your account",
  subtitle: "Your specialist uses these details to reach you about your requests.",
  submit: "Continue to your workspace",
  saving: "Saving…",
  next: "Continue",
  back: "Back",
  company: "Company name",
  noCompany: "I don’t have a company",
  matchTitle: "Is this your company?",
  matchSubtitle: "It uses the same email domain as you.",
  join: "Yes, ask to join",
  createInstead: (company: string) => `No, create ${company} as my organization`,
  createTitle: "Create your company",
  createSubtitle: "We didn’t find a company for your email address.",
  create: (company: string) => `Create ${company}`,
  approval: "PakFactory checks this before linking you. You can send requests in the meantime.",
} as const;
