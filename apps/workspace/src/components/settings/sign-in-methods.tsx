import { Button } from "@pakfactory/ui/components/button";
import { cn } from "@pakfactory/ui/lib/utils";
import { SettingsSection } from "@/components/settings/settings-section";
import type { GoogleLinkStatus } from "@/lib/api/google-link";
import { startGoogleLinkAction, unlinkGoogleAction } from "@/lib/auth/google-link-actions";
import { googleSignInMethod } from "@/lib/auth/google-link-state";
import { GOOGLE_LINK_FALLBACK, GOOGLE_LINK_RESULTS, SETTINGS_COPY } from "@/lib/copy/settings";

type SignInMethodsProps = {
  status: GoogleLinkStatus;
  /** `?google=` from the link callback or the unlink action. */
  result?: string;
};

/** Settings → Sign-in methods: link or unlink one Google account (PLAT-132 / PLAT-133). */
export function SignInMethods({ status, result }: SignInMethodsProps) {
  const notice = result ? (GOOGLE_LINK_RESULTS[result] ?? GOOGLE_LINK_FALLBACK) : null;
  const method = googleSignInMethod(status);
  const description = {
    linked: SETTINGS_COPY.googleLinked,
    "google-only": SETTINGS_COPY.googleOnly,
    "not-linked": SETTINGS_COPY.googleNotLinked,
    "not-linkable": SETTINGS_COPY.googleNotLinkable,
  }[method];

  return (
    <SettingsSection title={SETTINGS_COPY.signInMethodsTitle}>
      <div className="flex flex-col gap-3 p-4 text-sm">
        {notice ? (
          <p
            role="status"
            className={cn(notice.tone === "error" ? "text-destructive" : "text-foreground")}
          >
            {notice.text}
          </p>
        ) : null}
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-medium text-foreground">{SETTINGS_COPY.googleLabel}</p>
            <p className="text-muted-foreground">{description}</p>
          </div>
          {method === "linked" ? (
            <form action={unlinkGoogleAction}>
              <Button type="submit" variant="outline" size="sm">
                {SETTINGS_COPY.googleUnlink}
              </Button>
            </form>
          ) : method === "not-linked" ? (
            <form action={startGoogleLinkAction}>
              <Button type="submit" variant="outline" size="sm">
                {SETTINGS_COPY.googleLink}
              </Button>
            </form>
          ) : null}
        </div>
      </div>
    </SettingsSection>
  );
}
