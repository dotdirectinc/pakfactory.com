import type { ReactNode } from "react";
import { ProfileSetupForm } from "@/components/onboarding/profile-setup-form";
import { OnboardingShell } from "@/components/shell/onboarding-shell";
import { WorkspaceShell } from "@/components/shell/workspace-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentViewer, loadMe } from "@/lib/auth/session";
import { screenFor } from "@/lib/workspace/status-gate";

/**
 * Every workspace route needs a signed-in buyer (PLAT-122). What opens follows
 * `/customer/me` status (PLAT-133): an unfinished sign-up or a missing profile comes first.
 */
export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [me, viewer] = await Promise.all([loadMe(), getCurrentViewer()]);
  const screen = screenFor(me.status);

  if (screen === "registration-incomplete") {
    return (
      <OnboardingShell email={viewer.email}>
        <EmptyState
          title="We're finishing your sign-up"
          description="Your email is confirmed, but we couldn't finish setting up your account. Sign out and sign in again to complete it."
        />
      </OnboardingShell>
    );
  }

  if (screen === "profile-required") {
    return (
      <OnboardingShell email={viewer.email}>
        <ProfileSetupForm />
      </OnboardingShell>
    );
  }

  return <WorkspaceShell viewer={viewer}>{children}</WorkspaceShell>;
}
