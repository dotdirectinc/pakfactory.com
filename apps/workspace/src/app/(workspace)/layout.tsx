import type { ReactNode } from "react";
import { WorkspaceShell } from "@/components/shell/workspace-shell";
import { getCurrentViewer } from "@/lib/auth/session";

export default async function WorkspaceLayout({
  children,
}: {
  children: ReactNode;
}) {
  const viewer = await getCurrentViewer();
  return <WorkspaceShell viewer={viewer}>{children}</WorkspaceShell>;
}
