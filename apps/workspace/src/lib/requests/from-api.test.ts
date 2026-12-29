import assert from "node:assert/strict";
import { test } from "node:test";
import { type ApiCustomerRequestDetail, mapDetail, statusLabel, summarySubtitle, summaryTitle } from "./from-api";

const base: ApiCustomerRequestDetail = {
  id: "req_01jnd9w2g0e00800000000005a", reference: "RQ-2026-00003", status: "IN_REVIEW",
  submittedAt: "2026-12-29T15:00:00.000Z", contactName: "Ada Buyer", companyName: "Ada Co", entryKind: "products",
  lineCount: 2, mine: true, contactEmail: "ada@example.test", targetDeliveryDate: null,
  brief: {
    requirements: { notes: "N/A", timeline: "6-8 weeks", packagingContents: "N/A" },
    shipTo: { line1: "1 King St", city: "Toronto", region: "ON", country: "Canada", postalCode: "M5H 1A1" },
    services: ["structural-design"], serviceTitles: ["Structural design"],
    metadata: { entryKind: "products", source: "Request Builder" },
  },
  lines: [
    { lineKey: "rql_b", position: 2, quantities: [500], productSlug: "mailer-box", asSubmitted: { productSlug: "mailer-box" } },
    { lineKey: "rql_a", position: 1, quantities: [1000, 5000], productSlug: "reverse-tuck-end",
      asSubmitted: { title: "Reverse Tuck End Box", notes: "Pantone 7528 C", contents: "Serum bottles",
        dimensions: { unit: "in", external: [{ axis: "L", value: "3" }, { axis: "W", value: "3" }, { axis: "D", value: "6" }] },
        customizations: [{ id: "c1", label: "Foil stamping", properties: ["Gold"] }, { id: "c2", label: "Matte lamination" }] } },
  ],
};

test("customer statuses get buyer wording; an unknown one reads as Received", () => {
  assert.equal(statusLabel("NEEDS_INFO"), "Needs info");
  assert.equal(statusLabel("IN_PROGRESS"), "In progress");
  assert.equal(statusLabel("SOMETHING_NEW"), "Received");
});

test("the detail maps the brief and lines in position order, and N/A placeholders read as not set", () => {
  const mapped = mapDetail(base);
  assert.equal(mapped.title, "Reverse Tuck End Box");
  assert.equal(mapped.summary, "Reverse Tuck End Box · 1,000, 5,000 units + 1 more");
  assert.equal(mapped.contents, "");
  assert.equal(mapped.timeline, "6-8 weeks");
  assert.deepEqual(mapped.services, ["Structural design"]);
  assert.equal(mapped.shipTo?.city, "Toronto");
  assert.deepEqual(mapped.lines.map((l) => l.id), ["rql_a", "rql_b"]);
  assert.deepEqual(mapped.lines[0], { id: "rql_a", productName: "Reverse Tuck End Box", productSlug: "reverse-tuck-end",
    quantity: "1,000, 5,000", contents: "Serum bottles", dimensions: "Outside 3 × 3 × 6 in", customizations: ["Foil stamping (Gold)", "Matte lamination"],
    notes: "Pantone 7528 C" });
  assert.equal(mapped.lines[1]?.productName, "mailer-box");
});

test("a services-only request with no lines and an unreadable brief still maps", () => {
  const services = mapDetail({ ...base, entryKind: "services", lineCount: 0, lines: [] });
  assert.equal(services.title, "Services request");
  assert.equal(services.summary, "Structural design");
  const broken = mapDetail({ ...base, brief: "not an object", lines: [] });
  assert.equal(broken.shipTo, null);
  assert.deepEqual(broken.services, []);
});

test("list rows: title from the kind of request, and a colleague's request says who sent it", () => {
  assert.equal(summaryTitle(base), "Product request");
  assert.equal(summarySubtitle(base), "2 items");
  assert.equal(summarySubtitle({ ...base, mine: false }), "2 items · sent by Ada Buyer");
  assert.equal(summarySubtitle({ ...base, lineCount: 0, mine: false, contactName: null }), "No product items · sent by a colleague");
});

test("the website's default draft name gives way to the product name; a buyer's own name is kept", () => {
  const brief = { ...(base.brief as object), metadata: { title: "Draft quote request - Dec 29, 2026" } };
  assert.equal(mapDetail({ ...base, brief }).title, "Reverse Tuck End Box");
  const named = { ...(base.brief as object), metadata: { title: "Holiday cartons" } };
  assert.equal(mapDetail({ ...base, brief: named }).title, "Holiday cartons");
  const ownDraftWord = { ...(base.brief as object), metadata: { title: "Draft request for holiday mailers" } };
  assert.equal(mapDetail({ ...base, brief: ownDraftWord }).title, "Draft request for holiday mailers");
});

test("express requests show their quantities and the brief notes; placeholder contacts read as not set", () => {
  const express = mapDetail({ ...base, entryKind: "express", lineCount: 0, lines: [],
    contactName: "N/A N/A", contactEmail: "na@pakfactory.com",
    brief: { requirements: { notes: "Rigid box, magnetic lid", expressQuantity: 2500, expressQuantities: [2500, 5000] },
      shipTo: { city: "N/A", country: "N/A" }, services: [] } });
  assert.equal(express.title, "Quick quote request");
  assert.equal(express.quantity, "2,500, 5,000");
  assert.equal(express.summary, "2,500, 5,000 units");
  assert.equal(express.notes, "Rigid box, magnetic lid");
  assert.equal(express.contactName, "");
  assert.equal(express.contactEmail, "");
  assert.equal(express.shipTo, null);
  assert.equal(summarySubtitle({ ...base, mine: false, contactName: "N/A N/A" }), "2 items · sent by a colleague");
});

test("inside dimensions, dimension notes and customization notes are shown", () => {
  const [line] = mapDetail({ ...base, lines: [{ lineKey: "rql_x", position: 1, quantities: [100], productSlug: "box",
    asSubmitted: { dimensions: { unit: "mm", internal: [{ axis: "L", value: "80" }, { axis: "W", value: "60" }],
      externalNote: "Fits a 50 ml jar", consultation: true },
    customizations: [{ id: "c", label: "Insert", note: "EVA foam" }] } }] }).lines;
  assert.equal(line?.dimensions, "Outside Fits a 50 ml jar; Inside 80 × 60 mm (help me choose)");
  assert.deepEqual(line?.customizations, ["Insert: EVA foam"]);
});
