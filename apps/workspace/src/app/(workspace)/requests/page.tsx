import { EmptyState } from "@/components/ui/empty-state";
import { RequestList } from "@/components/requests/request-list";
import { listRequests } from "@/lib/api/requests";
import { REQUESTS_COPY } from "@/lib/copy/requests";

export const metadata = {
  title: "Your Requests",
};

export const dynamic = "force-dynamic";

export default async function RequestsPage() {
  const requests = await listRequests();

  return (
    <div className="flex w-full flex-col gap-6">
      <h1 className="text-xl font-semibold tracking-tight text-foreground">
        {REQUESTS_COPY.title}
      </h1>
      <p className="text-sm text-muted-foreground">
        Sample requests for the preview. Your real requests appear here once the requests API is connected.
      </p>

      {requests.length === 0 ? (
        <EmptyState
          title={REQUESTS_COPY.emptyTitle}
          description={REQUESTS_COPY.emptyDescription}
        />
      ) : (
        <RequestList requests={requests} />
      )}
    </div>
  );
}
