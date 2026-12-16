import { FileText, House, Settings, User, type LucideIcon } from "lucide-react";
import { HOME_COPY } from "@/lib/copy/home";
import { SETTINGS_COPY } from "@/lib/copy/settings";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

export type WorkspaceNavItem = {
  href: string;
  label: string;
  icon: LucideIcon;
};

/** Top-level workspace modules. Future modules (Quotes, Orders, Messages) append here. */
export const PRIMARY_NAV_ITEMS: readonly WorkspaceNavItem[] = [
  {
    href: WORKSPACE_ROUTES.home,
    label: HOME_COPY.navLabel,
    icon: House,
  },
  {
    href: WORKSPACE_ROUTES.requests,
    label: "Requests",
    icon: FileText,
  },
];

/** Footer navigation items pinned to the bottom of the primary sidebar. */
export const FOOTER_NAV_ITEMS: readonly WorkspaceNavItem[] = [
  {
    href: WORKSPACE_ROUTES.settings,
    label: SETTINGS_COPY.title,
    icon: Settings,
  },
];

/** Settings sub-sidebar items (Panel 2). Future tabs (Security, Notifications, Company) append here. */
export const SETTINGS_NAV_ITEMS: readonly WorkspaceNavItem[] = [
  {
    href: WORKSPACE_ROUTES.settingsProfile,
    label: SETTINGS_COPY.profileTab,
    icon: User,
  },
];

export function isWorkspaceNavActive(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}
