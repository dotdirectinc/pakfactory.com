import type { ReactNode } from "react";
import { headers } from "next/headers";
import { OnboardingFlow } from "@/components/onboarding";
import { OnboardingShell, WorkspaceShell } from "@/components/shell";
import { EmptyState } from "@/components/ui";
import { getNoCompanyPreference } from "@/lib/api/account";
import { isCompanyStepEnabled } from "@/lib/api/company";
import { isLocalOnboardingFormEnabled } from "@/lib/auth/dev-bypass";
import { getCurrentViewer, loadMe } from "@/lib/auth/session";
import { initialProfileSetupValues } from "@/lib/onboarding/schema";
import { safeNext, WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import { needsOnboardingScreen, screenFor } from "@/lib/workspace/status-gate";

/**
 * Every workspace route needs a signed-in buyer (PLAT-122). What opens follows
 * `/customer/me` status (PLAT-133): an unfinished sign-up or a missing profile shows its screen
 * in place, on the URL the buyer opened (PLAT-219, decision 2026-12-14), so the deep link is kept.
 * Locally, `WORKSPACE_LOCAL_ONBOARDING=form` shows the form the same way so it can be previewed.
 */
export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [me, viewer] = await Promise.all([loadMe(), getCurrentViewer()]);
  const screen = screenFor(me.status);
  const localPreview = isLocalOnboardingFormEnabled();

  if (needsOnboardingScreen(screen, localPreview)) {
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

    const path = safeNext((await headers()).get("x-workspace-path") ?? WORKSPACE_ROUTES.home);
    const askCompany = isCompanyStepEnabled();
    const noCompanySaved = await getNoCompanyPreference();
    return (
      <OnboardingFlow
        email={viewer.email}
        askCompany={askCompany}
        initialValues={initialProfileSetupValues(me, { askCompany, noCompanySaved })}
        next={path}
      />
    );
  }

  return <WorkspaceShell viewer={viewer}>{children}</WorkspaceShell>;
}
