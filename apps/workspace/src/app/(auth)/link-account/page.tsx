import { redirect } from "next/navigation";
import { AuthActionForm } from "@/components/auth";
import { readPendingAccountLink } from "@/lib/auth/account-link";
import { confirmAccountLink, resendAccountLink } from "@/lib/auth/account-link-actions";
import { ACCOUNT_LINK_COPY } from "@/lib/copy/auth";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export const metadata = { title: "Link your account — PakFactory Workspace" };

export default async function LinkAccountPage() {
  const link = await readPendingAccountLink();
  if (!link) redirect(`${WORKSPACE_ROUTES.login}?notice=link_expired`);
  return (
    <AuthActionForm
      title={ACCOUNT_LINK_COPY.title}
      subtitle={ACCOUNT_LINK_COPY.subtitle(link.email, link.method)}
      fields={[{ name: "code", label: ACCOUNT_LINK_COPY.codeLabel, autoComplete: "one-time-code", inputMode: "numeric" }]}
      submitLabel={ACCOUNT_LINK_COPY.submit}
      pendingLabel={ACCOUNT_LINK_COPY.submitting}
      action={confirmAccountLink}
      secondary={{ label: ACCOUNT_LINK_COPY.resend, action: resendAccountLink }}
      footer={{ text: ACCOUNT_LINK_COPY.footerText, linkLabel: ACCOUNT_LINK_COPY.footerLink, href: WORKSPACE_ROUTES.login }}
    />
  );
}
