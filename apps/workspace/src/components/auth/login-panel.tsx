"use client";

import { LoginForm } from "@pakfactory/auth-ui/login-form";
import { signIn } from "@/lib/auth/actions";
import { AUTH_LINKS, LOGIN_COPY } from "@/lib/copy/auth";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/** The shared PakFactory sign-in form (`@pakfactory/auth-ui`) on the platform Customer API. */
export function LoginPanel({ next, notice }: { next?: string; notice?: string }) {
  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      {notice ? (
        <p role="status" className="rounded-md border border-border bg-muted px-4 py-3 text-sm">
          {notice}
        </p>
      ) : null}
      <LoginForm
        copy={LOGIN_COPY}
        next={next}
        onSubmit={(form) => signIn({}, form)}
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
