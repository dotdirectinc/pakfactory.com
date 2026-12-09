import { AuthActionForm } from "@/components/auth/auth-action-form";
import { requestPasswordReset } from "@/lib/auth/actions";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export const metadata = { title: "Reset your password — PakFactory Workspace" };

export default function ForgotPasswordPage() {
  return (
    <AuthActionForm
      title="Reset your password"
      subtitle="We'll email you a code to set a new one."
      fields={[{ name: "email", label: "Email", type: "email", autoComplete: "email" }]}
      submitLabel="Send code"
      pendingLabel="Sending…"
      action={requestPasswordReset}
      footer={{ text: "Remembered it?", linkLabel: "Sign in", href: WORKSPACE_ROUTES.login }}
    />
  );
}
