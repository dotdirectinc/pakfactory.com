import type { BuyerRequestSummary } from "@/lib/api/requests";
import { HOME_COPY } from "@/lib/copy/home";
import { requestDetailHref, WORKSPACE_ROUTES } from "@/lib/workspace/routes";
import type {
  WorkspaceSearchHit,
  WorkspaceSearchResponse,
  WorkspaceSearchScope,
  WorkspaceSearchSection,
} from "@/lib/search/types";

const WORKSPACE_PAGES: readonly WorkspaceSearchHit[] = [
  {
    id: "page-home",
    title: HOME_COPY.navLabel,
    subtitle: "Your workspace start page",
    href: WORKSPACE_ROUTES.home,
  },
  {
    id: "page-requests",
    title: "Your Requests",
    subtitle: "View and track your submitted quote requests",
    href: WORKSPACE_ROUTES.requests,
  },
  {
    id: "page-settings-profile",
    title: "Profile",
    subtitle: "Settings · Contact details, addresses, and preferences",
    href: WORKSPACE_ROUTES.settingsProfile,
  },
];

function requestToHit(request: BuyerRequestSummary): WorkspaceSearchHit {
  return {
    id: `req-${request.id}`,
    title: request.title,
    subtitle: `${request.reference} · ${request.summary}`,
    href: requestDetailHref(request.id),
    badge: request.status,
  };
}

export function runWorkspaceSearch(input: {
  query: string;
  scope: WorkspaceSearchScope;
  requests: BuyerRequestSummary[];
}): WorkspaceSearchResponse {
  const query = input.query.trim();
  const needle = query.toLowerCase();
  const { scope, requests } = input;

  const sections: WorkspaceSearchSection[] = [];

  if (scope === "all" || scope === "requests") {
    const matchedRequests = needle
      ? requests.filter(
          (req) =>
            req.title.toLowerCase().includes(needle) ||
            req.summary.toLowerCase().includes(needle) ||
            req.reference.toLowerCase().includes(needle),
        )
      : requests.slice(0, 5);

    if (matchedRequests.length > 0) {
      sections.push({
        id: "requests",
        title: needle ? "Requests" : "Recent requests",
        hits: matchedRequests.map(requestToHit),
      });
    }
  }

  if (scope === "all" || scope === "pages") {
    const matchedPages = needle
      ? WORKSPACE_PAGES.filter(
          (page) =>
            page.title.toLowerCase().includes(needle) ||
            page.subtitle.toLowerCase().includes(needle),
        )
      : [...WORKSPACE_PAGES];

    if (matchedPages.length > 0) {
      sections.push({
        id: "pages",
        title: "Pages",
        hits: matchedPages,
      });
    }
  }

  return { query, scope, sections };
}
