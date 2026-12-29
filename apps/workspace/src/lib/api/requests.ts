import "server-only";
import { accessToken } from "@/lib/auth/session";
import { ApiError, customerApi } from "@/lib/customer-api/client";
import {
  type ApiCustomerRequestDetail,
  type ApiCustomerRequestSummary,
  type BuyerRequestStatus,
  type MappedLine,
  type MappedShipTo,
  mapDetail,
  statusLabel,
  summarySubtitle,
  summaryTitle,
} from "@/lib/requests/from-api";

/**
 * Typed Requests API seam (PLAT-124 / PLAT-126), backed by Business Services since PLAT-127:
 * `GET /customer/requests` and `GET /customer/requests/{id}` (PLAT-125). The API answers with the
 * buyer's own requests and, once PakFactory links them to a company, their colleagues' too.
 */

export type BuyerRequestSummary = {
  /** The request's `req_` id, used in the detail URL. */
  id: string;
  reference: string;
  submittedAt: string;
  title: string;
  summary: string;
  itemCount: number;
  status: BuyerRequestStatus;
  /** False for a colleague's request (same company). */
  mine: boolean;
};

export type BuyerRequestShipTo = MappedShipTo;
export type BuyerRequestLine = MappedLine;

export type BuyerRequestDetail = BuyerRequestSummary & {
  contactName: string;
  contactEmail: string;
  /** The buyer's free-text brief. */
  notes: string;
  /** Quick-quote quantities; empty for product and services requests. */
  quantity: string;
  timeline: string;
  contents: string;
  shipTo: BuyerRequestShipTo | null;
  services: string[];
  lines: BuyerRequestLine[];
};

/** The API caps a page at 100; the Workspace reads at most five pages (the newest 500). */
const PAGE_SIZE = 100;
const MAX_PAGES = 5;

export async function listRequests(): Promise<BuyerRequestSummary[]> {
  const token = await accessToken();
  const items: ApiCustomerRequestSummary[] = [];
  let cursor: string | null = null;
  for (let page = 0; page < MAX_PAGES; page += 1) {
    const query: string = cursor ? `&cursor=${encodeURIComponent(cursor)}` : "";
    const result: { items: ApiCustomerRequestSummary[]; nextCursor: string | null } = await customerApi(
      "GET", `/customer/requests?limit=${PAGE_SIZE}${query}`, { accessToken: token });
    items.push(...(Array.isArray(result.items) ? result.items : []));
    cursor = result.nextCursor;
    if (!cursor) break;
  }
  return items.map((item) => ({
    id: item.id,
    reference: item.reference,
    submittedAt: item.submittedAt,
    title: summaryTitle(item),
    summary: summarySubtitle(item),
    itemCount: item.lineCount,
    status: statusLabel(item.status),
    mine: item.mine,
  }));
}

/** Null when the request does not exist or is not the buyer's (the API answers 404 for both). */
export async function getRequest(id: string): Promise<BuyerRequestDetail | null> {
  if (!/^req_[0-9a-z]{26}$/.test(id)) return null;
  let detail: ApiCustomerRequestDetail;
  try {
    detail = await customerApi<ApiCustomerRequestDetail>("GET", `/customer/requests/${id}`,
      { accessToken: await accessToken() });
  } catch (error) {
    if (error instanceof ApiError && (error.status === 404 || error.status === 400)) return null;
    throw error;
  }
  const mapped = mapDetail(detail);
  return {
    id: detail.id,
    reference: detail.reference,
    submittedAt: detail.submittedAt,
    title: mapped.title,
    summary: mapped.summary,
    itemCount: detail.lineCount,
    status: statusLabel(detail.status),
    mine: detail.mine,
    contactName: mapped.contactName,
    contactEmail: mapped.contactEmail,
    notes: mapped.notes,
    quantity: mapped.quantity,
    timeline: mapped.timeline,
    contents: mapped.contents,
    shipTo: mapped.shipTo,
    services: mapped.services,
    lines: mapped.lines,
  };
}
