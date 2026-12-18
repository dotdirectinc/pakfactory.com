"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { markCompanyLinkSeen } from "@/lib/api/account";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/** Hides the "You're part of …" banner for good. `false`: not saved, so the banner stays. */
export async function dismissCompanyLinkAction(): Promise<boolean> {
  try {
    await markCompanyLinkSeen();
  } catch (error) {
    unstable_rethrow(error); // The sign-in redirect of an ended session.
    return false;
  }
  revalidatePath(WORKSPACE_ROUTES.home);
  return true;
}
