/**
 * Typed Requests API seam (PLAT-124 / PLAT-126).
 * Backed by mock data until Business Services integration in PLAT-127.
 */

export type BuyerRequestSummary = {
  id: string;
  reference: string;
  submittedAt: string;
  title: string;
  summary: string;
  itemCount: number;
  status: "Pending";
};

export type BuyerRequestShipTo = {
  line1: string;
  line2: string;
  city: string;
  region: string;
  country: string;
  postalCode: string;
};

export type BuyerRequestLine = {
  id: string;
  productName: string;
  productSlug: string;
  quantity: string;
  dimensions: string;
  customizations: string[];
  notes: string;
};

export type BuyerRequestDetail = BuyerRequestSummary & {
  contactEmail: string;
  timeline: string;
  contents: string;
  shipTo: BuyerRequestShipTo | null;
  services: string[];
  lines: BuyerRequestLine[];
};

const MOCK_REQUESTS: BuyerRequestDetail[] = [
  {
    id: "rfq-1001",
    reference: "RFQ-2026-1001",
    submittedAt: "2026-12-01T15:30:00.000Z",
    title: "Holiday skincare folding cartons",
    summary: "Reverse Tuck End Box · 5,000 units",
    itemCount: 2,
    status: "Pending",
    contactEmail: "alex.buyer@example.com",
    timeline: "6–8 weeks",
    contents: "30ml glass dropper bottles",
    shipTo: {
      line1: "200 Bay St",
      line2: "Suite 1200",
      city: "Toronto",
      region: "ON",
      country: "Canada",
      postalCode: "M5J 2J2",
    },
    services: ["Structural design", "Color matching"],
    lines: [
      {
        id: "line-1",
        productName: "Reverse Tuck End Box",
        productSlug: "reverse-tuck-end-box",
        quantity: "5,000",
        dimensions: "3 × 3 × 6 in",
        customizations: ["Matte lamination", "Gold foil stamping"],
        notes: "Match Pantone 7528 C on outer panels.",
      },
      {
        id: "line-2",
        productName: "Corrugated Mailer Box",
        productSlug: "mailer-box",
        quantity: "2,500",
        dimensions: "9 × 6 × 3 in",
        customizations: ["Inside & outside print"],
        notes: "",
      },
    ],
  },
  {
    id: "rfq-1002",
    reference: "RFQ-2026-1002",
    submittedAt: "2026-11-24T18:10:00.000Z",
    title: "Q1 retail rigid gift box",
    summary: "Two-Piece Rigid Box · 1,000 units",
    itemCount: 1,
    status: "Pending",
    contactEmail: "alex.buyer@example.com",
    timeline: "8–10 weeks",
    contents: "Candle + matches gift set",
    shipTo: null,
    services: ["Custom foam insert"],
    lines: [
      {
        id: "line-3",
        productName: "Two-Piece Rigid Box",
        productSlug: "two-piece-rigid-box",
        quantity: "1,000",
        dimensions: "8 × 8 × 4 in",
        customizations: ["Soft-touch lamination", "Debossing"],
        notes: "Include EVA insert cutout for 8oz jar.",
      },
    ],
  },
];

export async function listRequests(): Promise<BuyerRequestSummary[]> {
  return MOCK_REQUESTS.map(
    ({ id, reference, submittedAt, title, summary, itemCount, status }) => ({
      id,
      reference,
      submittedAt,
      title,
      summary,
      itemCount,
      status,
    }),
  );
}

export async function getRequest(id: string): Promise<BuyerRequestDetail | null> {
  return MOCK_REQUESTS.find((req) => req.id === id) ?? null;
}
