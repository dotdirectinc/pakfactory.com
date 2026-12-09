"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronLeft, Search } from "lucide-react";
import { Input } from "@pakfactory/ui/components/input";
import { cn } from "@pakfactory/ui/lib/utils";
import {
  isWorkspaceNavActive,
  SETTINGS_NAV_ITEMS,
} from "@/components/shell/workspace-nav";
import { SETTINGS_COPY } from "@/lib/copy/settings";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

type WorkspaceSettingsSidebarProps = {
  pathname: string;
};

/**
 * Panel 2 in the 3-panel Settings layout.
 * Uses existing bg-muted / border-border / bg-background tokens.
 */
export function WorkspaceSettingsSidebar({
  pathname,
}: WorkspaceSettingsSidebarProps) {
  const [query, setQuery] = useState("");
  const needle = query.trim().toLowerCase();

  const items = needle
    ? SETTINGS_NAV_ITEMS.filter((item) =>
        item.label.toLowerCase().includes(needle),
      )
    : SETTINGS_NAV_ITEMS;

  return (
    <aside
      aria-label="Settings navigation"
      className="hidden w-60 shrink-0 flex-col border-l border-border bg-muted px-3 py-4 text-foreground md:flex"
    >
      <Link
        href={WORKSPACE_ROUTES.requests}
        className="flex h-8 items-center gap-1 rounded-md px-1 text-sm font-semibold text-foreground transition-colors hover:bg-background/60"
      >
        <ChevronLeft className="size-4 text-muted-foreground" aria-hidden />
        <span>{SETTINGS_COPY.title}</span>
      </Link>

      <div className="relative mt-4">
        <Search
          className="pointer-events-none absolute top-1/2 left-3 size-3.5 -translate-y-1/2 text-muted-foreground"
          aria-hidden
        />
        <Input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search settings"
          aria-label="Search settings"
          className="h-9 bg-background pl-8 text-xs"
        />
      </div>

      <nav className="mt-4 flex flex-1 flex-col gap-1">
        {items.map((item) => {
          const Icon = item.icon;
          const active = isWorkspaceNavActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center gap-2 rounded-md px-3 text-sm font-medium transition-colors",
                active
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              <span className="truncate">{item.label}</span>
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
