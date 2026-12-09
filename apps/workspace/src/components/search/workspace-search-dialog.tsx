"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { FileText, Search } from "lucide-react";
import { Badge } from "@pakfactory/ui/components/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@pakfactory/ui/components/dialog";
import { Input } from "@pakfactory/ui/components/input";
import { cn } from "@pakfactory/ui/lib/utils";
import { useWorkspaceSearch } from "@/components/search/workspace-search-provider";
import type {
  WorkspaceSearchResponse,
  WorkspaceSearchScope,
} from "@/lib/search/types";

const SCOPES: readonly { id: WorkspaceSearchScope; label: string }[] = [
  { id: "all", label: "All" },
  { id: "requests", label: "Requests" },
  { id: "pages", label: "Pages" },
];

export function WorkspaceSearchDialog() {
  const { open, setOpen, query, setQuery, scope, setScope } =
    useWorkspaceSearch();
  const [data, setData] = useState<WorkspaceSearchResponse | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch("/api/search", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ query, scope }),
          signal: controller.signal,
        });
        if (res.ok) {
          const json = (await res.json()) as WorkspaceSearchResponse;
          setData(json);
        }
      } catch (err) {
        if ((err as { name?: string }).name !== "AbortError") {
          setData(null);
        }
      } finally {
        setLoading(false);
      }
    }, 120);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, scope]);

  const sections = data?.sections ?? [];

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogContent showCloseButton={false} className="gap-4 p-4 sm:max-w-xl">
        <DialogHeader className="sr-only">
          <DialogTitle>Search workspace</DialogTitle>
        </DialogHeader>

        <div className="relative">
          <Search
            className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden
          />
          <Input
            type="search"
            autoFocus
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search requests, RFQs, or pages…"
            aria-label="Search workspace"
            className="pl-9"
          />
        </div>

        <div className="flex items-center gap-2">
          {SCOPES.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setScope(item.id)}
              className={cn(
                "rounded-md px-3 py-1 text-xs font-medium transition-colors",
                scope === item.id
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="max-h-80 overflow-y-auto">
          {loading && !data ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              Searching…
            </p>
          ) : sections.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No results found.
            </p>
          ) : (
            <div className="flex flex-col gap-4">
              {sections.map((section) => (
                <div key={section.id} className="flex flex-col gap-1">
                  <h3 className="px-2 text-xs font-medium text-muted-foreground">
                    {section.title}
                  </h3>
                  <ul className="flex flex-col gap-1">
                    {section.hits.map((hit) => (
                      <li key={hit.id}>
                        <Link
                          href={hit.href}
                          onClick={() => setOpen(false)}
                          className="flex items-center justify-between gap-4 rounded-md px-2 py-2 text-sm transition-colors hover:bg-muted"
                        >
                          <div className="flex min-w-0 items-center gap-2">
                            <FileText
                              className="size-4 shrink-0 text-muted-foreground"
                              aria-hidden
                            />
                            <div className="min-w-0">
                              <p className="truncate font-medium text-foreground">
                                {hit.title}
                              </p>
                              <p className="truncate text-xs text-muted-foreground">
                                {hit.subtitle}
                              </p>
                            </div>
                          </div>
                          {hit.badge ? (
                            <Badge
                              variant="secondary"
                              className="shrink-0 rounded-md font-normal"
                            >
                              {hit.badge}
                            </Badge>
                          ) : null}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
