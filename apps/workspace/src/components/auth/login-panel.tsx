"use client";

import { LoginForm } from "@pakfactory/auth-ui/login-form";
import { GoogleSignInButton } from "./google-sign-in-button";
import { signIn } from "@/lib/auth/actions";
import { AUTH_LINKS, LOGIN_COPY } from "@/lib/copy/auth";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/** The shared PakFactory sign-in form (`@pakfactory/auth-ui`) on the platform Customer API. */
export function LoginPanel({
  next,
  notice,
  error,
}: {
  next?: string;
  notice?: string;
  /** A failed "Continue with Google" (`?google=` on /login). */
  error?: string;
}) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      {notice ? (
        <p role="status" className="rounded-md border border-border bg-muted px-4 py-3 text-sm">
          {notice}
        </p>
      ) : null}
      {error ? (
        <p role="alert" className="rounded-md border border-destructive/40 px-4 py-3 text-sm text-destructive">
          {error}
        </p>
      ) : null}
      <LoginForm
        copy={LOGIN_COPY}
        next={next}
        onSubmit={async (form) => {
          const result = await signIn({}, form);
          if (result.redirectTo) {
            window.location.assign(result.redirectTo);
            return;
          }
          return result;
        }}
        googleSlot={<GoogleSignInButton label={LOGIN_COPY.continueWithGoogle} next={next} />}
        hrefs={{
          forgotPassword: WORKSPACE_ROUTES.forgotPassword,
          signUp: WORKSPACE_ROUTES.signUp,
          terms: AUTH_LINKS.terms,
          privacy: AUTH_LINKS.privacy,
        }}
      />
    </div>
  );
}
