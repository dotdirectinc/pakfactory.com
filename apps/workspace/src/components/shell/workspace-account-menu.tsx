"use client";

import Image from "next/image";
import Link from "next/link";
import { HelpCircle, LogOut, Settings, User } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@pakfactory/ui/components/dropdown-menu";
import { cn } from "@pakfactory/ui/lib/utils";
import { signOutAction } from "@/lib/auth/actions";
import type { WorkspaceViewer } from "@/lib/auth/session";
import { SETTINGS_COPY } from "@/lib/copy/settings";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

type WorkspaceAccountMenuProps = {
  viewer: WorkspaceViewer;
  collapsed: boolean;
  /** True when the current route is inside /settings/*, so the gear shows its active state. */
  settingsActive: boolean;
};

/**
 * Shopify-style bottom-left account popover, with a Settings gear on the right
 * of the profile row when the rail is expanded. Collapsed rail hides the gear;
 * Settings stays reachable from the dropdown.
 * Wired to src/lib/auth/actions.ts so PLAT-122 only swaps the Cognito adapter.
 */
export function WorkspaceAccountMenu({
  viewer,
  collapsed,
  settingsActive,
}: WorkspaceAccountMenuProps) {
  return (
    <DropdownMenu>
      <div className="flex w-full shrink-0 items-center bg-foreground/[0.05]">
        <DropdownMenuTrigger asChild>
          <button
            type="button"
            title={viewer.name}
            aria-label="Account menu"
            className={cn(
              "flex min-w-0 items-center text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring",
              collapsed ? "w-full justify-center py-3" : "flex-1 gap-2 px-3 py-3",
            )}
          >
            <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-background p-0.5 shadow-xs">
              <Image
                src="/avatar.png"
                alt=""
                width={32}
                height={32}
                className="size-full object-contain"
              />
            </span>
            {!collapsed ? (
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-foreground">
                  {viewer.name}
                </p>
                <p className="truncate text-[11px] text-muted-foreground">
                  {viewer.company ?? viewer.email}
                </p>
              </div>
            ) : null}
          </button>
        </DropdownMenuTrigger>

        {!collapsed ? (
          <Link
            href={WORKSPACE_ROUTES.settings}
            title={SETTINGS_COPY.title}
            aria-label={SETTINGS_COPY.title}
            aria-current={settingsActive ? "page" : undefined}
            className={cn(
              "mr-3 flex size-8 shrink-0 items-center justify-center rounded-md transition-colors",
              settingsActive
                ? "bg-background text-foreground shadow-xs"
                : "text-muted-foreground hover:bg-background/60 hover:text-foreground",
            )}
          >
            <Settings className="size-4" aria-hidden />
          </Link>
        ) : null}
      </div>

      <DropdownMenuContent side="top" align="start" className="w-64">
        <DropdownMenuLabel className="flex items-center gap-2 py-2">
          <span className="flex size-7 shrink-0 items-center justify-center rounded-md bg-muted text-xs font-bold text-foreground">
            {viewer.workspaceInitials}
          </span>
          <span className="truncate text-sm font-semibold text-foreground">
            {viewer.workspaceName}
          </span>
        </DropdownMenuLabel>

        <DropdownMenuSeparator />

        <div className="flex items-center gap-2 px-2 py-2">
          <span className="flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-full border border-border bg-background p-0.5">
            <Image
              src="/avatar.png"
              alt=""
              width={32}
              height={32}
              className="size-full object-contain"
            />
          </span>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-foreground">
              {viewer.name}
            </p>
            <p className="truncate text-xs text-muted-foreground">
              {viewer.email}
            </p>
          </div>
        </div>

        {/* No prefetch: with an expired token it would renew the session while the buyer logs out. */}
        <DropdownMenuItem asChild>
          <Link href={WORKSPACE_ROUTES.settingsProfile} prefetch={false}>
            <User className="size-4" aria-hidden />
            Profile
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <Link href={WORKSPACE_ROUTES.settings} prefetch={false}>
            <Settings className="size-4" aria-hidden />
            {SETTINGS_COPY.title}
          </Link>
        </DropdownMenuItem>

        <DropdownMenuItem asChild>
          <a
            href="https://pakfactory.com/contact"
            target="_blank"
            rel="noreferrer"
          >
            <HelpCircle className="size-4" aria-hidden />
            Help Center
          </a>
        </DropdownMenuItem>

        <DropdownMenuSeparator />

        <form action={signOutAction}>
          <DropdownMenuItem asChild>
            <button type="submit" className="w-full cursor-pointer">
              <LogOut className="size-4" aria-hidden />
              Log out
            </button>
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
