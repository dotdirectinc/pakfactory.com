import { WorkspaceShell } from "@/components/shell/workspace-shell";

export default function Loading() {
  return (
    <WorkspaceShell>
      <div className="flex flex-col gap-4">
        <div className="h-6 w-48 animate-pulse rounded-md bg-muted" />
        <div className="h-32 w-full animate-pulse rounded-lg bg-muted" />
      </div>
    </WorkspaceShell>
  );
}
