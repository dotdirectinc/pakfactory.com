import { redirect } from "next/navigation";
import { AuthActionForm } from "@/components/auth/auth-action-form";
import { signUp } from "@/lib/auth/actions";
import { hasLiveSession } from "@/lib/auth/session";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export const metadata = { title: "Create your account — PakFactory Workspace" };

export default async function SignUpPage() {
  if (await hasLiveSession()) redirect(WORKSPACE_ROUTES.home);
  return (
    <AuthActionForm
      title="Create your account"
      subtitle="We'll email you a code to confirm your address."
      fields={[
        { name: "email", label: "Email", type: "email", autoComplete: "email" },
        {
          name: "password",
          label: "Password",
          type: "password",
          autoComplete: "new-password",
          hint: "At least 8 characters, with upper- and lower-case letters, a number and a symbol.",
        },
      ]}
      submitLabel="Create account"
      pendingLabel="Creating…"
      action={signUp}
      footer={{ text: "Already have an account?", linkLabel: "Sign in", href: WORKSPACE_ROUTES.login }}
    />
  );
}
