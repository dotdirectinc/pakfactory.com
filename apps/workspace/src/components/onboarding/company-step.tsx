"use client";

import { useEffect, useRef } from "react";
import { Building2 } from "lucide-react";
import { Button } from "@pakfactory/ui/components/button";
import type { CompanyChoice, CompanyMatch } from "@/lib/account/types";
import { ONBOARDING_COPY } from "@/lib/copy/onboarding";

type CompanyStepProps = {
  match: CompanyMatch | null;
  /** The name the buyer typed in the step before. */
  companyName: string;
  pending: boolean;
  error: string | null;
  onChoose: (choice: CompanyChoice) => void;
  onBack: () => void;
};

/**
 * The second set-up step (PLAT-215): join the company at the buyer's email domain, or create the one
 * they typed. A typed name is never looked up: the answer would show who PakFactory works with.
 */
export function CompanyStep({ match, companyName, pending, error, onChoose, onBack }: CompanyStepProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);

  const create = () => onChoose("create");
  const shown = match ?? { name: companyName, city: null };
  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 ref={heading} tabIndex={-1} className="text-2xl font-semibold tracking-tight outline-none">
          {match ? ONBOARDING_COPY.matchTitle : ONBOARDING_COPY.createTitle}
        </h1>
        <p className="text-sm text-muted-foreground">
          {match ? ONBOARDING_COPY.matchSubtitle : ONBOARDING_COPY.createSubtitle}
        </p>
      </div>

      <div className="flex items-center gap-4 rounded-xl border border-border p-4">
        <span className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-muted-foreground">
          <Building2 className="size-4" aria-hidden />
        </span>
        <div className="flex min-w-0 flex-col text-sm">
          <p className="font-semibold break-words text-foreground">{shown.name}</p>
          {shown.city ? <p className="text-muted-foreground">{shown.city}</p> : null}
        </div>
      </div>

      <p className="text-sm text-muted-foreground">{ONBOARDING_COPY.approval}</p>

      {error ? (
        <p role="alert" className="text-sm text-destructive">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button
          type="button"
          size="lg"
          className="h-auto min-h-10 w-full whitespace-normal"
          disabled={pending}
          onClick={match ? () => onChoose("join") : create}
        >
          {match ? ONBOARDING_COPY.join : ONBOARDING_COPY.create(companyName)}
        </Button>
        {match ? (
          <Button
            type="button"
            size="lg"
            variant="outline"
            className="h-auto min-h-10 w-full whitespace-normal"
            disabled={pending}
            onClick={create}
          >
            {ONBOARDING_COPY.createInstead(companyName)}
          </Button>
        ) : null}
        <Button type="button" size="lg" variant="ghost" className="w-full" disabled={pending} onClick={onBack}>
          {ONBOARDING_COPY.back}
        </Button>
      </div>
    </section>
  );
}
