/** Typed route registry for @pakfactory/workspace. */
export const WORKSPACE_ROUTES = {
  home: "/",
  requests: "/requests",
  settings: "/settings",
  settingsProfile: "/settings/profile",
  health: "/health",
} as const;

export function requestDetailHref(id: string): string {
  return `${WORKSPACE_ROUTES.requests}/${id}`;
}
