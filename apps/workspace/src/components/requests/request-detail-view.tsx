import Link from "next/link";
import { ArrowLeft, Mail } from "lucide-react";
import { Badge } from "@pakfactory/ui/components/badge";
import { Button } from "@pakfactory/ui/components/button";
import { LocalTime } from "@pakfactory/ui/components/local-time";
import type { BuyerRequestDetail } from "@/lib/api/requests";
import { REQUESTS_COPY } from "@/lib/copy/requests";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

type RequestDetailViewProps = {
  request: BuyerRequestDetail;
};

export function RequestDetailView({ request }: RequestDetailViewProps) {
  const mailtoHref = `mailto:${REQUESTS_COPY.quotesEmail}?subject=${encodeURIComponent(
    `Question about ${request.reference}`,
  )}`;

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-2">
        <Link
          href={WORKSPACE_ROUTES.requests}
          className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
        >
          <ArrowLeft className="size-4" aria-hidden />
          {REQUESTS_COPY.backToRequests}
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2">
              <h1 className="text-xl font-semibold tracking-tight text-foreground">
                {request.title}
              </h1>
              <Badge variant="secondary" className="rounded-md font-normal">
                {request.status}
              </Badge>
            </div>
            <p className="text-sm text-muted-foreground">
              {request.reference} ·{" "}
              <LocalTime
                iso={request.submittedAt}
                preset="shortDate"
                fallback={REQUESTS_COPY.notSet}
              />
            </p>
          </div>
          <Button asChild variant="outline" size="sm">
            <a href={mailtoHref}>
              <Mail className="size-4" aria-hidden />
              {REQUESTS_COPY.emailTeam}
            </a>
          </Button>
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <section className="flex flex-col gap-4 lg:col-span-2">
          <h2 className="text-sm font-semibold text-foreground">
            {REQUESTS_COPY.itemsHeading} ({request.lines.length})
          </h2>
          <div className="flex flex-col gap-4">
            {request.lines.map((line) => (
              <div
                key={line.id}
                className="flex flex-col gap-4 rounded-lg border border-border bg-background p-4"
              >
                <div className="flex items-baseline justify-between gap-4">
                  <h3 className="text-base font-medium text-foreground">
                    {line.productName}
                  </h3>
                  <span className="text-sm text-muted-foreground tabular-nums">
                    {REQUESTS_COPY.fieldQuantity}: {line.quantity}
                  </span>
                </div>
                <dl className="grid gap-2 text-sm sm:grid-cols-2">
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {REQUESTS_COPY.fieldDimensions}
                    </dt>
                    <dd className="text-foreground">
                      {line.dimensions || REQUESTS_COPY.notSet}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-muted-foreground">
                      {REQUESTS_COPY.fieldCustomizations}
                    </dt>
                    <dd className="text-foreground">
                      {line.customizations.length > 0
                        ? line.customizations.join(", ")
                        : REQUESTS_COPY.notSet}
                    </dd>
                  </div>
                  {line.contents ? (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">
                        {REQUESTS_COPY.fieldContents}
                      </dt>
                      <dd className="text-foreground">{line.contents}</dd>
                    </div>
                  ) : null}
                  {line.notes ? (
                    <div className="sm:col-span-2">
                      <dt className="text-xs text-muted-foreground">
                        {REQUESTS_COPY.fieldNotes}
                      </dt>
                      <dd className="text-foreground">{line.notes}</dd>
                    </div>
                  ) : null}
                </dl>
              </div>
            ))}
          </div>
        </section>

        <aside className="flex flex-col gap-4">
          <div className="flex flex-col gap-4 rounded-lg border border-border bg-background p-4">
            <h2 className="text-sm font-semibold text-foreground">
              {REQUESTS_COPY.briefHeading}
            </h2>
            <dl className="flex flex-col gap-2 text-sm">
              <div>
                <dt className="text-xs text-muted-foreground">
                  {REQUESTS_COPY.fieldContactEmail}
                </dt>
                <dd className="text-foreground">
                  {request.contactEmail || REQUESTS_COPY.notSet}
                </dd>
              </div>
              {request.contactName ? (
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {REQUESTS_COPY.fieldContactName}
                  </dt>
                  <dd className="text-foreground">{request.contactName}</dd>
                </div>
              ) : null}
              {request.quantity ? (
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {REQUESTS_COPY.fieldQuantity}
                  </dt>
                  <dd className="text-foreground tabular-nums">{request.quantity}</dd>
                </div>
              ) : null}
              <div>
                <dt className="text-xs text-muted-foreground">
                  {REQUESTS_COPY.fieldContents}
                </dt>
                <dd className="text-foreground">
                  {request.contents || REQUESTS_COPY.notSet}
                </dd>
              </div>
              <div>
                <dt className="text-xs text-muted-foreground">
                  {REQUESTS_COPY.fieldTimeline}
                </dt>
                <dd className="text-foreground">
                  {request.timeline || REQUESTS_COPY.notSet}
                </dd>
              </div>
              {request.notes ? (
                <div>
                  <dt className="text-xs text-muted-foreground">
                    {REQUESTS_COPY.fieldRequestNotes}
                  </dt>
                  <dd className="whitespace-pre-line text-foreground">{request.notes}</dd>
                </div>
              ) : null}
            </dl>
          </div>

          {request.shipTo ? (
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-4 text-sm">
              <h2 className="text-sm font-semibold text-foreground">
                {REQUESTS_COPY.shipToHeading}
              </h2>
              <p className="text-muted-foreground">
                {[
                  [request.shipTo.line1, request.shipTo.line2].filter(Boolean).join(", "),
                  [
                    request.shipTo.city,
                    [request.shipTo.region, request.shipTo.postalCode].filter(Boolean).join(" "),
                  ]
                    .filter(Boolean)
                    .join(", "),
                  request.shipTo.country,
                ]
                  .filter(Boolean)
                  .map((part, index) => (
                    <span key={index} className="block">
                      {part}
                    </span>
                  ))}
              </p>
            </div>
          ) : null}

          {request.services.length > 0 ? (
            <div className="flex flex-col gap-2 rounded-lg border border-border bg-background p-4 text-sm">
              <h2 className="text-sm font-semibold text-foreground">
                {REQUESTS_COPY.servicesHeading}
              </h2>
              <ul className="flex flex-wrap gap-2">
                {request.services.map((service) => (
                  <li key={service}>
                    <Badge variant="outline" className="font-normal">
                      {service}
                    </Badge>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </aside>
      </div>
    </div>
  );
}
