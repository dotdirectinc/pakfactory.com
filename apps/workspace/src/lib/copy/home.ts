/** "Acme Co." already ends the sentence. */
const sentence = (company: string) => (company.endsWith(".") ? company : `${company}.`);

export const HOME_COPY = {
  navLabel: "Home",
  startTitle: "Start a request",
  startDescription: "Tell us what you need and our packaging specialists will get back to you with a quote.",
  startAction: "Start a request",
  notLinkedTitle: "You’re not linked to a company yet.",
  notLinkedDescription:
    "PakFactory links your account to your company, usually after your first request. You can send requests now.",
  yourCompany: "Your company",
  pendingTitle: (company: string) => `PakFactory is linking you to ${sentence(company)}`,
  pendingDescription: "We’re verifying your account. You can keep sending requests.",
  declinedTitle: (company: string) => `We couldn’t link you to ${sentence(company)}`,
  declinedDescription: "Your requests stay with you. Questions? Ask your specialist.",
  linkedTitle: (company: string) => `You’re part of ${sentence(company)}`,
  gotIt: "Got it",
  dismissFailed: "That didn’t work. Try again.",
} as const;

/** "Welcome, Ada", or "Welcome" when the profile has no first name. */
export function homeGreeting(firstName: string | null | undefined): string {
  const name = firstName?.trim();
  return name ? `Welcome, ${name}` : "Welcome";
}
