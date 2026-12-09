import Link from "next/link";
import { Button } from "@pakfactory/ui/components/button";
import { WorkspaceShell } from "@/components/shell/workspace-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export default function NotFound() {
  return (
    <WorkspaceShell>
      <EmptyState
        title="Page not found"
        description="The page you requested does not exist or is no longer available."
        action={
          <Button asChild variant="outline">
            <Link href={WORKSPACE_ROUTES.requests}>Back to Requests</Link>
          </Button>
        }
      />
    </WorkspaceShell>
  );
}
