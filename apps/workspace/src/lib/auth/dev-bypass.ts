/**
 * Local-only preview of the set-up form while signed in as a buyer who is past
 * PROFILE_REQUIRED. Never active on Vercel production (including the demo host).
 */

type Env = {
  NODE_ENV?: string;
  VERCEL_ENV?: string;
  WORKSPACE_LOCAL_ONBOARDING?: string;
};

/** True when the workspace layout should show the set-up form instead of the shell. */
export function isLocalOnboardingFormEnabled(env: Env = process.env): boolean {
  return (
    env.NODE_ENV === "development" &&
    env.WORKSPACE_LOCAL_ONBOARDING === "form" &&
    env.VERCEL_ENV !== "production"
  );
}
