export const HOME_COPY = {
  navLabel: "Home",
  startTitle: "Start a request",
  startDescription: "Tell us what you need and our packaging specialists will get back to you with a quote.",
  startAction: "Start a request",
} as const;

/** "Welcome, Ada", or "Welcome" when the profile has no first name. */
export function homeGreeting(firstName: string | null | undefined): string {
  const name = firstName?.trim();
  return name ? `Welcome, ${name}` : "Welcome";
}
