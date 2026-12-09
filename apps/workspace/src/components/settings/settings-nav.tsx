"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@pakfactory/ui/lib/utils";
import { SETTINGS_COPY } from "@/lib/copy/settings";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

const SETTINGS_TABS = [
  { href: WORKSPACE_ROUTES.settingsProfile, label: SETTINGS_COPY.profileTab },
] as const;

export function SettingsNav() {
  const pathname = usePathname();

  return (
    <nav aria-label="Settings sections" className="flex items-center gap-2">
      {SETTINGS_TABS.map((tab) => {
        const active =
          pathname === tab.href || pathname.startsWith(`${tab.href}/`);
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={active ? "page" : undefined}
            className={cn(
              "rounded-md px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "bg-muted text-foreground"
                : "text-muted-foreground hover:text-foreground",
            )}
          >
            {tab.label}
          </Link>
        );
      })}
    </nav>
  );
}
