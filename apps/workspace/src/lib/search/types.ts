export type WorkspaceSearchScope = "all" | "requests" | "pages";

export type WorkspaceSearchHit = {
  id: string;
  title: string;
  subtitle: string;
  href: string;
  badge?: string;
};

export type WorkspaceSearchSection = {
  id: "requests" | "pages";
  title: string;
  hits: WorkspaceSearchHit[];
};

export type WorkspaceSearchResponse = {
  query: string;
  scope: WorkspaceSearchScope;
  sections: WorkspaceSearchSection[];
};

export function isWorkspaceSearchScope(
  value: unknown,
): value is WorkspaceSearchScope {
  return value === "all" || value === "requests" || value === "pages";
}
