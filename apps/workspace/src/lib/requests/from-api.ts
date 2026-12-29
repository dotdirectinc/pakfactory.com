/**
 * Maps the Business Services customer Request DTOs (PLAT-125, `GET /customer/requests` and
 * `GET /customer/requests/{id}`) to the Workspace's buyer view types. Pure: no fetch, no session.
 *
 * The brief is the website Request Builder body as the buyer sent it (`website-request-builder.v1`).
 * It is read defensively: every field is optional here, and the website's "N/A" placeholders
 * (sent where the buyer left a field empty) show as "not set".
 */

export type CustomerRequestStatus = "RECEIVED" | "IN_REVIEW" | "NEEDS_INFO" | "IN_PROGRESS" | "CLOSED";

export type ApiCustomerRequestSummary = {
  id: string;
  reference: string;
  status: CustomerRequestStatus;
  submittedAt: string;
  contactName: string | null;
  companyName: string | null;
  entryKind: string | null;
  lineCount: number;
  mine: boolean;
};

export type ApiCustomerRequestLine = {
  lineKey: string;
  position: number;
  quantities: number[];
  productSlug: string | null;
  asSubmitted: unknown;
};

export type ApiCustomerRequestDetail = ApiCustomerRequestSummary & {
  contactEmail: string | null;
  targetDeliveryDate: string | null;
  brief: unknown;
  lines: ApiCustomerRequestLine[];
};

export type BuyerRequestStatus = "Received" | "In review" | "Needs info" | "In progress" | "Closed";

export const STATUS_LABEL: Record<CustomerRequestStatus, BuyerRequestStatus> = {
  RECEIVED: "Received",
  IN_REVIEW: "In review",
  NEEDS_INFO: "Needs info",
  IN_PROGRESS: "In progress",
  CLOSED: "Closed",
};

const ENTRY_KIND_TITLE: Record<string, string> = {
  express: "Quick quote request",
  products: "Product request",
  services: "Services request",
};

type Obj = Record<string, unknown>;
const obj = (value: unknown): Obj => (value && typeof value === "object" && !Array.isArray(value) ? (value as Obj) : {});
const arr = (value: unknown): unknown[] => (Array.isArray(value) ? value : []);
/** A trimmed string, or "" for anything else and for the website's "N/A" placeholder. */
const text = (value: unknown): string => {
  const trimmed = typeof value === "string" ? value.trim() : "";
  return trimmed === "N/A" ? "" : trimmed;
};
const quantityText = (quantities: unknown[]): string =>
  quantities.filter((q): q is number => typeof q === "number" && Number.isFinite(q))
    .map((q) => q.toLocaleString("en-US")).join(", ");

export function statusLabel(status: string): BuyerRequestStatus {
  return STATUS_LABEL[status as CustomerRequestStatus] ?? "Received";
}

/** The list row needs no brief: the title falls back to the kind of request. */
export function summaryTitle(summary: ApiCustomerRequestSummary): string {
  return ENTRY_KIND_TITLE[summary.entryKind ?? ""] ?? "Request";
}

/** The website sends "N/A" names and this address when a services-only buyer left contact blank. */
const PLACEHOLDER_EMAIL = "na@pakfactory.com";

export function contactNameOf(name: string | null): string {
  return (name ?? "").split(/\s+/).map(text).filter(Boolean).join(" ");
}

export function contactEmailOf(email: string | null): string {
  const value = text(email);
  return value.toLowerCase() === PLACEHOLDER_EMAIL ? "" : value;
}

export function summarySubtitle(summary: ApiCustomerRequestSummary): string {
  const items = summary.lineCount === 1 ? "1 item" : `${summary.lineCount} items`;
  const sender = contactNameOf(summary.contactName);
  const by = summary.mine ? "" : sender ? ` · sent by ${sender}` : " · sent by a colleague";
  return `${summary.lineCount > 0 ? items : "No product items"}${by}`;
}

export type MappedLine = {
  id: string;
  productName: string;
  productSlug: string;
  quantity: string;
  /** What goes in the box, per line (the website asks it per product). */
  contents: string;
  dimensions: string;
  customizations: string[];
  notes: string;
};

function dimensionsText(value: unknown): string {
  const dims = obj(value);
  const unit = text(dims.unit);
  const side = (label: string, axes: unknown, note: unknown): string => {
    const values = arr(axes).map((axis) => text(obj(axis).value)).filter(Boolean);
    const measured = values.length ? `${values.join(" × ")}${unit ? ` ${unit}` : ""}` : "";
    const parts = [measured, text(note)].filter(Boolean).join(", ");
    return parts ? `${label} ${parts}` : "";
  };
  const external = side("Outside", dims.external, dims.externalNote);
  const internal = side("Inside", dims.internal, dims.internalNote);
  const both = [external, internal].filter(Boolean).join("; ");
  if (both) return dims.consultation === true ? `${both} (help me choose)` : both;
  return dims.consultation === true ? "Help me choose" : "";
}

function customizationText(value: unknown): string {
  const pick = obj(value);
  const label = text(pick.label);
  const properties = arr(pick.properties).map(text).filter(Boolean);
  const withProperties = properties.length ? `${label} (${properties.join(", ")})` : label;
  const note = text(pick.note);
  return label && note ? `${withProperties}: ${note}` : withProperties;
}

export function mapLine(line: ApiCustomerRequestLine): MappedLine {
  const sent = obj(line.asSubmitted);
  const slug = line.productSlug ?? text(sent.productSlug);
  return {
    id: line.lineKey,
    productName: text(sent.title) || slug || "Product",
    productSlug: slug,
    quantity: quantityText(arr(line.quantities).length ? arr(line.quantities) : arr(sent.quantities)),
    contents: text(sent.contents),
    dimensions: dimensionsText(sent.dimensions),
    customizations: arr(sent.customizations).map(customizationText).filter(Boolean),
    notes: text(sent.notes),
  };
}

export type MappedShipTo = { line1: string; line2: string; city: string; region: string; country: string; postalCode: string };

function shipTo(value: unknown): MappedShipTo | null {
  const address = obj(value);
  const mapped = {
    line1: text(address.line1), line2: text(address.line2), city: text(address.city),
    region: text(address.region), country: text(address.country), postalCode: text(address.postalCode),
  };
  return Object.values(mapped).some(Boolean) ? mapped : null;
}

export type MappedDetail = {
  title: string;
  summary: string;
  /** The buyer's free-text brief. */
  notes: string;
  /** Quick-quote quantities (express requests carry no lines). */
  quantity: string;
  contactName: string;
  contactEmail: string;
  timeline: string;
  contents: string;
  shipTo: MappedShipTo | null;
  services: string[];
  lines: MappedLine[];
};

export function mapDetail(detail: ApiCustomerRequestDetail): MappedDetail {
  const brief = obj(detail.brief);
  const requirements = obj(brief.requirements);
  const metadata = obj(brief.metadata);
  const lines = [...(arr(detail.lines) as ApiCustomerRequestLine[])].sort((a, b) => a.position - b.position).map(mapLine);
  const serviceTitles = arr(brief.serviceTitles).map(text).filter(Boolean);
  const services = serviceTitles.length ? serviceTitles : arr(brief.services).map(text).filter(Boolean);
  const first = lines[0];
  // The website names every unnamed draft "Draft quote request - <date>"; once sent, a product name reads better.
  const named = text(metadata.title);
  const title = (/^draft (quote )?request\s+-\s/i.test(named) ? "" : named) || first?.productName || summaryTitle(detail);
  const expressQuantity = quantityText(arr(requirements.expressQuantities))
    || quantityText([requirements.expressQuantity]);
  const summary = first
    ? [first.productName, first.quantity ? `${first.quantity} units` : ""].filter(Boolean).join(" · ")
      + (lines.length > 1 ? ` + ${lines.length - 1} more` : "")
    : detail.entryKind === "express" && expressQuantity ? `${expressQuantity} units`
    : services.length ? services.join(", ")
    : summarySubtitle(detail);
  return {
    title,
    summary,
    notes: text(requirements.notes),
    quantity: detail.entryKind === "express" ? expressQuantity : "",
    contactName: contactNameOf(detail.contactName),
    contactEmail: contactEmailOf(detail.contactEmail),
    timeline: text(requirements.timeline),
    contents: text(requirements.packagingContents),
    shipTo: shipTo(brief.shipTo),
    services,
    lines,
  };
}
