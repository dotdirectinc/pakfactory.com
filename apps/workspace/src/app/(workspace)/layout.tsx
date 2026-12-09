import type { ReactNode } from "react";
import { ProfileSetupForm } from "@/components/onboarding/profile-setup-form";
import { WorkspaceShell } from "@/components/shell/workspace-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { getCurrentViewer, loadMe } from "@/lib/auth/session";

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

  if (me.status === "REGISTRATION_INCOMPLETE") {
    return (
      <WorkspaceShell viewer={viewer}>
        <EmptyState
          title="We're finishing your sign-up"
          description="Your email is confirmed, but we couldn't finish setting up your account. Sign out and sign in again to complete it."
        />
      </WorkspaceShell>
    );
  }

  if (me.status === "PROFILE_REQUIRED") {
    return (
      <WorkspaceShell viewer={viewer}>
        <ProfileSetupForm email={viewer.email} />
      </WorkspaceShell>
    );
  }

  return <WorkspaceShell viewer={viewer}>{children}</WorkspaceShell>;
}
