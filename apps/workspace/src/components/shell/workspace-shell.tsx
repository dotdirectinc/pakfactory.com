"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@pakfactory/ui/lib/utils";
import {
  FOOTER_NAV_ITEMS,
  isNavActive,
  PRIMARY_NAV_ITEMS,
} from "./nav";
import { SearchDialog, SearchProvider } from "@/components/search";
import { SettingsSidebar } from "./settings-sidebar";
import { Sidebar } from "./sidebar";
import type { WorkspaceViewer } from "@/lib/auth/session";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

type WorkspaceShellProps = {
  children?: ReactNode;
  viewer?: WorkspaceViewer;
};

/**
 * PakFactory customer workspace shell.
 * 2-panel layout on primary modules; 3-panel layout on /settings/* where
 * Panel 1 auto-collapses to an icon rail so focus stays on Settings.
 */
export function WorkspaceShell({ children, viewer }: WorkspaceShellProps) {
  const pathname = usePathname();
  const [manualCollapsed, setManualCollapsed] = useState(false);

  const inSettings = isNavActive(pathname, WORKSPACE_ROUTES.settings);
  const sidebarCollapsed = inSettings || manualCollapsed;

  return (
    <SearchProvider>
      <div className="flex h-dvh flex-col bg-muted text-foreground md:flex-row">
      <header className="flex h-14 shrink-0 items-center justify-between gap-2 border-b border-border bg-muted px-4 md:hidden">
        <Link
          href={WORKSPACE_ROUTES.home}
          className="min-w-0 truncate text-sm font-semibold tracking-tight text-foreground"
        >
          {viewer?.workspaceName ?? "PakFactory"}
        </Link>
        <nav aria-label="Workspace navigation" className="flex shrink-0 items-center gap-1">
          {[...PRIMARY_NAV_ITEMS, ...FOOTER_NAV_ITEMS].map((item) => {
            const active = isNavActive(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "rounded-md px-2 py-1.5 text-xs font-medium transition-colors",
                  active
                    ? "bg-background text-foreground shadow-xs"
                    : "text-muted-foreground hover:text-foreground",
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </header>

      <Sidebar
        pathname={pathname}
        collapsed={sidebarCollapsed}
        lockedCollapsed={inSettings}
        onToggleCollapse={() => setManualCollapsed((prev) => !prev)}
        viewer={viewer}
      />

      {inSettings ? <SettingsSidebar pathname={pathname} /> : null}

      <main className="min-h-0 min-w-0 flex-1 overflow-auto bg-background px-4 py-6 text-foreground sm:px-6 lg:px-8 md:rounded-tl-xl md:border-l md:border-border">
        <div className="mx-auto w-full max-w-6xl">{children}</div>
      </main>
      <SearchDialog />
      </div>
    </SearchProvider>
  );
}
