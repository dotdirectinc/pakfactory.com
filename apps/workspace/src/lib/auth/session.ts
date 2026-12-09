import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

/**
 * Auth seam for @pakfactory/workspace (PLAT-122).
 * Mock implementation today; swap to Cognito Customer pool httpOnly session
 * reading and revocation in PLAT-122 without touching UI components.
 */

export type WorkspaceViewer = {
  name: string;
  email: string;
  workspaceName: string;
  initials: string;
};

const MOCK_VIEWER: WorkspaceViewer = {
  name: "Alex Buyer",
  email: "alex.buyer@example.com",
  workspaceName: "PakFactory",
  initials: "AB",
};

const MOCK_SESSION_COOKIE = "pf-workspace-mock-session";

export async function getCurrentViewer(): Promise<WorkspaceViewer> {
  return MOCK_VIEWER;
}

export async function signOutWorkspace(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.delete(MOCK_SESSION_COOKIE);
  redirect(WORKSPACE_ROUTES.home);
}
