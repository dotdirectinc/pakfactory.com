"use client";

import Link from "next/link";
import { PanelLeftClose, PanelLeftOpen, Search } from "lucide-react";
import { cn } from "@pakfactory/ui/lib/utils";
import {
  FOOTER_NAV_ITEMS,
  isWorkspaceNavActive,
  PRIMARY_NAV_ITEMS,
} from "@/components/shell/workspace-nav";
import { WorkspaceAccountMenu } from "@/components/shell/workspace-account-menu";
import { useWorkspaceSearch } from "@/components/search/workspace-search-provider";
import type { WorkspaceViewer } from "@/lib/auth/session";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

type WorkspaceSidebarProps = {
  pathname: string;
  collapsed: boolean;
  /** True when inside /settings/*, where Panel 1 stays locked in icon-rail mode. */
  lockedCollapsed: boolean;
  onToggleCollapse: () => void;
  viewer?: WorkspaceViewer;
};

export function WorkspaceSidebar({
  pathname,
  collapsed,
  lockedCollapsed,
  onToggleCollapse,
  viewer,
}: WorkspaceSidebarProps) {
  const { setOpen } = useWorkspaceSearch();

  return (
    <aside
      aria-label="Workspace sidebar"
      className={cn(
        "hidden shrink-0 flex-col bg-muted text-foreground transition-[width] duration-150 md:flex",
        collapsed ? "w-14" : "w-60",
      )}
    >
      <div
        className={cn(
          "flex min-h-0 flex-1 flex-col",
          collapsed ? "items-center px-2 pt-4 pb-3" : "px-3 pt-4 pb-3",
        )}
      >
        <div
          className={cn(
            "flex h-8 w-full items-center",
            collapsed ? "justify-center" : "justify-between px-1",
          )}
        >
        <Link
          href={WORKSPACE_ROUTES.requests}
          title="PakFactory Workspace"
          className="flex items-center gap-2 text-sm font-semibold tracking-tight text-foreground"
        >
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-background text-xs font-bold text-foreground shadow-xs">
            PF
          </span>
          {!collapsed ? <span>PakFactory</span> : null}
        </Link>

        {!lockedCollapsed && !collapsed ? (
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label="Collapse sidebar"
            className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
          >
            <PanelLeftClose className="size-4" aria-hidden />
          </button>
        ) : null}
      </div>

      {!lockedCollapsed && collapsed ? (
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label="Expand sidebar"
          title="Expand sidebar"
          className="mt-2 flex size-9 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-background/60 hover:text-foreground"
        >
          <PanelLeftOpen className="size-4" aria-hidden />
        </button>
      ) : null}

      <div className="mt-4 w-full">
        <button
          type="button"
          onClick={() => setOpen(true)}
          title="Search (⌘K)"
          className={cn(
            "flex h-9 w-full items-center rounded-md border border-border bg-background/70 text-xs text-muted-foreground transition-colors hover:bg-background hover:text-foreground",
            collapsed ? "justify-center px-0" : "justify-between px-3",
          )}
        >
          <span className="flex items-center gap-2">
            <Search className="size-3.5 shrink-0" aria-hidden />
            {!collapsed ? <span>Search</span> : null}
          </span>
          {!collapsed ? (
            <kbd className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              ⌘K
            </kbd>
          ) : null}
        </button>
      </div>

      <nav
        aria-label="Primary modules"
        className="mt-4 flex w-full flex-1 flex-col gap-1"
      >
        {PRIMARY_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isWorkspaceNavActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center rounded-md text-sm font-medium transition-colors",
                collapsed ? "justify-center px-0" : "gap-2 px-3",
                active
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </Link>
          );
        })}
      </nav>

      <div className="mt-auto flex w-full flex-col gap-2 pt-4">
        {FOOTER_NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = isWorkspaceNavActive(pathname, item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              title={collapsed ? item.label : undefined}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex h-9 items-center rounded-md text-sm font-medium transition-colors",
                collapsed ? "justify-center px-0" : "gap-2 px-3",
                active
                  ? "bg-background text-foreground shadow-xs"
                  : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
              )}
            >
              <Icon className="size-4 shrink-0" aria-hidden />
              {!collapsed ? <span className="truncate">{item.label}</span> : null}
            </Link>
          );
        })}
      </div>
      </div>

      {viewer ? (
        <WorkspaceAccountMenu viewer={viewer} collapsed={collapsed} />
      ) : null}
    </aside>
  );
}
