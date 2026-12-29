import { redirect } from "next/navigation";
import { LoginPanel } from "@/components/auth";
import { destinationAfterSignIn, hrefAfterSignIn } from "@/lib/auth/return-next";
import { hasLiveSession } from "@/lib/auth/session";
import { GOOGLE_SIGN_IN_ERRORS, GOOGLE_SIGN_IN_FALLBACK, LOGIN_NOTICES } from "@/lib/copy/auth";
import { safeNext } from "@/lib/workspace/routes";

export const metadata = { title: "Sign in — PakFactory Workspace" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; notice?: string; google?: string }>;
}) {
  const { next, notice, google } = await searchParams;
  if (await hasLiveSession()) {
    redirect(hrefAfterSignIn(await destinationAfterSignIn(safeNext(next))));
  }
  return (
    <LoginPanel
      next={next ? safeNext(next) : undefined}
      notice={notice ? LOGIN_NOTICES[notice] : undefined}
      error={google ? (GOOGLE_SIGN_IN_ERRORS[google] ?? GOOGLE_SIGN_IN_FALLBACK) : undefined}
    />
  );
}
