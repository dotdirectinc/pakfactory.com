import type { ReactNode } from "react";
import { signOutAction } from "@/lib/auth/actions";

type OnboardingShellProps = {
  email: string;
  children: ReactNode;
};

/**
 * Distraction-free shell for blocking account gates (`PROFILE_REQUIRED`,
 * `REGISTRATION_INCOMPLETE`) before the authenticated workspace opens.
 */
export function OnboardingShell({ email, children }: OnboardingShellProps) {
  return (
    <div className="flex min-h-dvh flex-col bg-background text-foreground">
      <header className="flex h-16 shrink-0 items-center justify-center px-6">
        <div
          aria-hidden="true"
          className="h-1 w-16 overflow-hidden rounded-full bg-muted"
        >
          <div className="h-full w-full rounded-full bg-primary" />
        </div>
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
