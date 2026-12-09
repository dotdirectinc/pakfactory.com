import { AuthActionForm } from "@/components/auth/auth-action-form";
import { resetPassword } from "@/lib/auth/actions";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export const metadata = { title: "Set a new password — PakFactory Workspace" };

export default async function ResetPasswordPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <AuthActionForm
      title="Set a new password"
      subtitle="If the address has an account, we've emailed it a code."
      fields={[
        { name: "email", label: "Email", type: "email", autoComplete: "email", defaultValue: email },
        { name: "code", label: "Code", autoComplete: "one-time-code", inputMode: "numeric" },
        { name: "password", label: "New password", type: "password", autoComplete: "new-password" },
      ]}
      submitLabel="Save password"
      pendingLabel="Saving…"
      action={resetPassword}
      footer={{ text: "Remembered it?", linkLabel: "Sign in", href: WORKSPACE_ROUTES.login }}
    />
  );
}
