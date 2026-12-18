import type { ReactNode } from "react";
import { loadMe } from "@/lib/auth/session";

/**
 * Signed-in set-up routes. No WorkspaceShell — OnboardingShell wraps each page's content.
 * `loadMe` redirects to sign-in when there is no session.
 */
export default async function OnboardingLayout({ children }: { children: ReactNode }) {
  await loadMe();
  return children;
}
