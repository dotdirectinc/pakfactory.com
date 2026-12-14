"use client";

import { useEffect } from "react";
import { Button } from "@pakfactory/ui/components/button";
import { WorkspaceShell } from "@/components/shell/workspace-shell";
import { EmptyState } from "@/components/ui/empty-state";
import { reportClientError } from "@/lib/observability/client-error";

type ErrorPageProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

export default function ErrorPage({ error, reset }: ErrorPageProps) {
  // PLAT-139: route, error type and digest only (see lib/observability/client-error.ts).
  useEffect(() => reportClientError("boundary", error), [error]);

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
