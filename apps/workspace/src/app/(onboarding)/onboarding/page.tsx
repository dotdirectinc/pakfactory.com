import { redirect } from "next/navigation";
import { OnboardingFlow } from "@/components/onboarding";
import { OnboardingShell } from "@/components/shell";
import { EmptyState } from "@/components/ui";
import { getNoCompanyPreference } from "@/lib/api/account";
import { isCompanyStepEnabled } from "@/lib/api/company";
import { isLocalOnboardingFormEnabled } from "@/lib/auth/dev-bypass";
import { getCurrentViewer, loadMe } from "@/lib/auth/session";
import { ONBOARDING_COPY } from "@/lib/copy/onboarding";
import { initialProfileSetupValues } from "@/lib/onboarding/schema";
import { safeNext, WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import { screenFor } from "@/lib/workspace/status-gate";

export const metadata = {
  title: ONBOARDING_COPY.title,
};

export const dynamic = "force-dynamic";

/**
 * Blocking set-up at `/onboarding`. Workspace pages redirect here when the account still needs
 * a profile (or when the local preview flag is on).
 */
export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const [{ next: nextParam }, me, viewer] = await Promise.all([
    searchParams,
    loadMe(),
    getCurrentViewer(),
  ]);
  const next = safeNext(nextParam);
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

  if (screen === "profile-required" || isLocalOnboardingFormEnabled()) {
    const askCompany = isCompanyStepEnabled();
    const noCompanySaved = await getNoCompanyPreference();
    return (
      <OnboardingFlow
        email={viewer.email}
        askCompany={askCompany}
        initialValues={initialProfileSetupValues(me, { askCompany, noCompanySaved })}
        next={next === WORKSPACE_ROUTES.home ? "" : next}
      />
    );
  }

  redirect(next);
}
