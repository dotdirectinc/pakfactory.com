"use server";

import { signOutWorkspace } from "@/lib/auth/session";

export async function signOutAction(): Promise<void> {
  await signOutWorkspace();
}
