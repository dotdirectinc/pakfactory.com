"use client";

import { startTransition, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@pakfactory/ui/components/button";
import { EmptyState } from "@/components/ui";
import { REQUESTS_COPY } from "@/lib/copy/requests";
import { reportClientError } from "@/lib/observability/client-error";

type RequestsErrorProps = {
  error: Error & { digest?: string };
  reset: () => void;
};

/** PLAT-127: a failed Requests API call keeps the workspace around it (the root boundary replaces the shell). */
export default function RequestsError({ error, reset }: RequestsErrorProps) {
  const router = useRouter();
  useEffect(() => reportClientError("boundary", error), [error]);

  return (
    <EmptyState
      title={REQUESTS_COPY.loadErrorTitle}
      description={REQUESTS_COPY.loadErrorDescription}
      action={
        <Button type="button" variant="outline" onClick={() =>
            // Ask the server again: reset() alone re-renders the cached failed result.
            startTransition(() => {
              router.refresh();
              reset();
            })
          }>
          Try again
        </Button>
      }
    />
  );
}
