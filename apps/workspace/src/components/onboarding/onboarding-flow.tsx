"use client";

import { useState, useTransition } from "react";
import { useWatch } from "react-hook-form";
import { OnboardingShell } from "@/components/shell";
import { CompanyStep } from "./company-step";
import { PersonStep } from "./person-step";
import type { CompanyChoice, CompanyMatch } from "@/lib/account/types";
import { useZodForm } from "@/lib/forms/use-zod-form";
import { completeProfileAction, findCompanyMatchAction } from "@/lib/onboarding/actions";
import {
  profileSetupSchema,
  type ProfileSetupValues,
} from "@/lib/onboarding/schema";

type OnboardingFlowProps = {
  email: string;
  askCompany: boolean;
  initialValues: ProfileSetupValues;
  /** The safe path the form shows on; the buyer stays there after save. */
  next: string;
};

/**
 * Controller for first-time set-up (PLAT-134): person step, then optional company step.
 * Shown in place by the workspace layout (PLAT-219), so `next` is the page the buyer opened.
 */
export function OnboardingFlow({ email, askCompany, initialValues, next }: OnboardingFlowProps) {
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  /** Set once the form is checked: the company step shows. */
  const [company, setCompany] = useState<{ match: CompanyMatch | null } | null>(null);

  const form = useZodForm(profileSetupSchema, {
    defaultValues: initialValues,
  });

  const noCompany = useWatch({ control: form.control, name: "noCompany" }) ?? false;

  function finish(values: ProfileSetupValues, choice: CompanyChoice) {
    setServerError(null);
    startTransition(async () => {
      const result = await completeProfileAction(values, choice, next);
      if (result?.redirectTo) {
        window.location.assign(result.redirectTo);
        return;
      }
      if (result?.error) {
        setServerError(result.error);
      }
    });
  }

  function onSubmit(values: ProfileSetupValues) {
    if (values.noCompany) return finish(values, "none");
    setServerError(null);
    startTransition(async () => {
      const { match, error } = await findCompanyMatchAction();
      if (error) setServerError(error);
      else setCompany({ match });
    });
  }

  // One shell for both steps, so that the step indicator moves instead of starting again.
  if (company) {
    const values = form.getValues();
    return (
      <OnboardingShell email={email} steps={{ current: 2, total: 2 }}>
        <CompanyStep
          match={company.match}
          companyName={values.companyName.trim()}
          pending={pending}
          error={serverError}
          onChoose={(choice) => finish(values, choice)}
          onBack={() => {
            setServerError(null);
            setCompany(null);
          }}
        />
      </OnboardingShell>
    );
  }

  return (
    <OnboardingShell email={email} steps={askCompany ? { current: 1, total: noCompany ? 1 : 2 } : undefined}>
      <PersonStep
        form={form}
        askCompany={askCompany}
        pending={pending}
        error={serverError}
        onSubmit={onSubmit}
      />
    </OnboardingShell>
  );
}
