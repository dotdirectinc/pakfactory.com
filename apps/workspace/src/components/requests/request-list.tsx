"use client";

import { useState } from "react";
import { Search } from "lucide-react";
import { Badge } from "@pakfactory/ui/components/badge";
import { Input } from "@pakfactory/ui/components/input";
import { LocalTime } from "@pakfactory/ui/components/local-time";
import { DataTable, type DataTableColumn } from "@/components/ui/data-table";
import { EmptyState } from "@/components/ui/empty-state";
import type { BuyerRequestSummary } from "@/lib/api/requests";
import { REQUESTS_COPY } from "@/lib/copy/requests";
import { requestDetailHref } from "@/lib/workspace/routes";

type RequestListProps = {
  requests: BuyerRequestSummary[];
};

const REQUEST_COLUMNS: readonly DataTableColumn<BuyerRequestSummary>[] = [
  {
    id: "request",
    header: REQUESTS_COPY.colRequest,
    cell: (request) => (
      <>
        <span className="block truncate font-medium text-foreground">
          {request.title}
        </span>
        <span className="block text-xs text-muted-foreground tabular-nums">
          <LocalTime
            iso={request.submittedAt}
            preset="shortDate"
            fallback={REQUESTS_COPY.notSet}
          />
        </span>
      </>
    ),
  },
  {
    id: "summary",
    header: REQUESTS_COPY.colSummary,
    cellClassName: "text-muted-foreground",
    cell: (request) => (
      <span className="block max-w-sm truncate">{request.summary}</span>
    ),
  },
  {
    id: "rfq",
    header: REQUESTS_COPY.colRfq,
    cellClassName: "whitespace-nowrap text-muted-foreground",
    cell: (request) => request.reference,
  },
  {
    id: "items",
    header: REQUESTS_COPY.colItems,
    align: "right",
    cellClassName: "text-muted-foreground",
    cell: (request) => request.itemCount,
  },
  {
    id: "status",
    header: REQUESTS_COPY.colStatus,
    cell: (request) => (
      <Badge variant="secondary" className="rounded-md font-normal">
        {request.status}
      </Badge>
    ),
  },
];

export function RequestList({ requests }: RequestListProps) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const filtered = needle
    ? requests.filter(
        (request) =>
          request.title.toLowerCase().includes(needle) ||
          request.summary.toLowerCase().includes(needle) ||
          request.reference.toLowerCase().includes(needle),
      )
    : requests;

  return (
    <div className="flex flex-col gap-4">
      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search requests or RFQ…"
          aria-label="Search requests"
          className="pl-9"
        />
      </div>

      <DataTable
        rows={filtered}
        getRowKey={(request) => request.id}
        columns={REQUEST_COLUMNS}
        getRowHref={(request) => requestDetailHref(request.id)}
        emptyState={
          <EmptyState
            title="No matching requests"
            description={`No requests match "${query.trim()}".`}
          />
        }
      />
    </div>
  );
}
