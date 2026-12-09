import { redirect } from "next/navigation";
import { LoginPanel } from "@/components/auth/login-panel";
import { hasLiveSession } from "@/lib/auth/session";
import { LOGIN_NOTICES } from "@/lib/copy/auth";
import { safeNext } from "@/lib/workspace/routes";

export const metadata = { title: "Sign in — PakFactory Workspace" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string; notice?: string }>;
}) {
  const { next, notice } = await searchParams;
  if (await hasLiveSession()) redirect(safeNext(next));
  return <LoginPanel next={next ? safeNext(next) : undefined} notice={notice ? LOGIN_NOTICES[notice] : undefined} />;
}
