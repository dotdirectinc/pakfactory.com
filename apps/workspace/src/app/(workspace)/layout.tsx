import type { ReactNode } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/shell";
import { isLocalOnboardingFormEnabled } from "@/lib/auth/dev-bypass";
import { getCurrentViewer, loadMe } from "@/lib/auth/session";
import { onboardingHref, WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import { needsOnboardingScreen, screenFor } from "@/lib/workspace/status-gate";

/**
 * Every workspace route needs a signed-in buyer (PLAT-122). What opens follows
 * `/customer/me` status (PLAT-133): unfinished sign-up or a missing profile goes to `/onboarding`.
 * Locally, `WORKSPACE_LOCAL_ONBOARDING=form` does the same so the form can be previewed.
 */
export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const [me, viewer] = await Promise.all([loadMe(), getCurrentViewer()]);
  if (needsOnboardingScreen(screenFor(me.status), isLocalOnboardingFormEnabled())) {
    const path = (await headers()).get("x-workspace-path") ?? WORKSPACE_ROUTES.home;
    redirect(onboardingHref(path));
  }

  return <WorkspaceShell viewer={viewer}>{children}</WorkspaceShell>;
}
