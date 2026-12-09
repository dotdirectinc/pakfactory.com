import { AuthActionForm } from "@/components/auth/auth-action-form";
import { resendCode, verifyEmail } from "@/lib/auth/actions";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export const metadata = { title: "Confirm your email — PakFactory Workspace" };

export default async function VerifyPage({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return (
    <AuthActionForm
      title="Check your email"
      subtitle="Enter the code we sent to confirm your address."
      fields={[
        { name: "email", label: "Email", type: "email", autoComplete: "email", defaultValue: email },
        { name: "code", label: "Code", autoComplete: "one-time-code", inputMode: "numeric" },
      ]}
      submitLabel="Confirm"
      pendingLabel="Confirming…"
      action={verifyEmail}
      secondary={{ label: "Send a new code", action: resendCode }}
      footer={{ text: "Already confirmed?", linkLabel: "Sign in", href: WORKSPACE_ROUTES.login }}
    />
  );
}
