"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { Building2, ChevronRight } from "lucide-react";
import { Button } from "@pakfactory/ui/components/button";
import { dismissCompanyLinkAction } from "@/lib/account/actions";
import type { CompanyNotice } from "@/lib/account/types";
import { HOME_COPY } from "@/lib/copy/home";
import { WORKSPACE_ROUTES } from "@/lib/workspace/routes";

type CompanyBannerProps = {
  notice: CompanyNotice;
  /** The linked company, or the one the buyer asked for. */
  companyName: string | null;
};

function textFor(notice: CompanyNotice, company: string | null): { title: string; description?: string } {
  if (company && notice === "linked") return { title: HOME_COPY.linkedTitle(company) };
  if (company && notice === "pending") {
    return { title: HOME_COPY.pendingTitle(company), description: HOME_COPY.pendingDescription };
  }
  if (company && notice === "declined") {
    return { title: HOME_COPY.declinedTitle(company), description: HOME_COPY.declinedDescription };
  }
  return { title: HOME_COPY.notLinkedTitle, description: HOME_COPY.notLinkedDescription };
}

/** Not linked: says who links the buyer. Linked: shows once, until "Got it" (PLAT-221). In between: the company request (PLAT-215). */
export function CompanyBanner({ notice, companyName }: CompanyBannerProps) {
  const [failed, setFailed] = useState(false);
  const [pending, startTransition] = useTransition();
  if (!notice) return null;

  function dismiss() {
    startTransition(async () => {
      try {
        setFailed(!(await dismissCompanyLinkAction()));
      } catch (error) {
        unstable_rethrow(error); // The sign-in redirect of an ended session.
        setFailed(true); // No connection: keep the page, and the banner with it.
      }
    });
  }

  const { title, description } = textFor(notice, companyName);
  return (
    <section className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-muted/40 p-4 text-sm">
      <div className="flex min-w-0 flex-1 basis-64 items-start gap-4">
        <Building2 className="mt-1 size-4 shrink-0 text-muted-foreground" aria-hidden />
        <div className="flex min-w-0 flex-col gap-1">
          <p className="font-semibold break-words text-foreground">{title}</p>
          {description ? <p className="text-muted-foreground">{description}</p> : null}
          {failed ? (
            <p role="alert" className="text-destructive">
              {HOME_COPY.dismissFailed}
            </p>
          ) : null}
        </div>
      </div>
      {notice === "linked" ? (
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={dismiss}
        >
          {HOME_COPY.gotIt}
        </Button>
      ) : (
        <Button asChild variant="outline" size="sm">
          <Link href={WORKSPACE_ROUTES.settingsProfile}>
            {HOME_COPY.yourCompany}
            <ChevronRight className="size-4" aria-hidden />
          </Link>
        </Button>
      )}
    </section>
  );
}
