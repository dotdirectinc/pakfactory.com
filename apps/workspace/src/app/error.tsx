"use client";

import { Button } from "@pakfactory/ui/components/button";
import { WorkspaceShell } from "@/components/shell/workspace-shell";
import { EmptyState } from "@/components/ui/empty-state";

type ErrorPageProps = {
  reset: () => void;
};

export default function ErrorPage({ reset }: ErrorPageProps) {
  return (
    <WorkspaceShell>
      <EmptyState
        title="Something went wrong"
        description="We could not load this page. Try again or refresh your browser."
        action={
          <Button type="button" variant="outline" onClick={reset}>
            Try again
          </Button>
        }
      />
    </WorkspaceShell>
  );
}
