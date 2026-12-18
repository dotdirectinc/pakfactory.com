import { redirect } from "next/navigation";
import { safeNext } from "@/lib/workspace/routes";

/**
 * Old set-up links (`/onboarding?next=…`). The form shows in place on every workspace route
 * (PLAT-219), so send the buyer to the page they were going to; its layout shows the form if needed.
 */
export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const { next } = await searchParams;
  redirect(safeNext(next));
}
