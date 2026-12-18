import type { ReactNode } from "react";
import { StepDots } from "@/components/ui";
import { signOutAction } from "@/lib/auth/actions";

type OnboardingShellProps = {
  email: string;
  /** Where the buyer is in set-up. Left out when there are no steps. */
  steps?: { current: number; total: number };
  children: ReactNode;
};

/**
 * Distraction-free shell for blocking account gates (`PROFILE_REQUIRED`,
 * `REGISTRATION_INCOMPLETE`) before the authenticated workspace opens.
 */
export function OnboardingShell({ email, steps, children }: OnboardingShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex h-16 shrink-0 items-center justify-center px-6">
        {steps ? <StepDots current={steps.current} total={steps.total} /> : null}
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-6 py-8">
        <div className="w-full max-w-md">{children}</div>
      </main>

      <footer className="flex shrink-0 items-center justify-center gap-2 px-6 py-6 text-xs text-muted-foreground">
        {email ? <span>Signed in as {email}</span> : null}
        {email ? <span aria-hidden="true">·</span> : null}
        <form action={signOutAction}>
          <button
            type="submit"
            className="underline underline-offset-4 transition-colors hover:text-foreground"
          >
            Sign out
          </button>
        </form>
      </footer>
    </div>
  );
}
