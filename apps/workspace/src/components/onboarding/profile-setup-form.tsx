"use client";

import { useActionState, type InputHTMLAttributes } from "react";
import { Button } from "@pakfactory/ui/components/button";
import { Input } from "@pakfactory/ui/components/input";
import { Label } from "@pakfactory/ui/components/label";
import { completeProfileAction, type ProfileSetupState } from "@/lib/onboarding/actions";

/** The first-time profile a new buyer completes before the workspace opens (PLAT-134). */
export function ProfileSetupForm({ email }: { email: string }) {
  const [state, action, pending] = useActionState<ProfileSetupState, FormData>(completeProfileAction, {});
  return (
    <section className="flex w-full max-w-lg flex-col gap-6">
      <div className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold tracking-tight">Tell us about you and your company</h1>
        <p className="text-sm text-muted-foreground">
          Signed in as {email}. We use this to set up your account with the right team.
        </p>
      </div>
      <form action={action} className="flex flex-col gap-4">
        <Field id="fullName" name="fullName" label="Full name" autoComplete="name" maxLength={200} required />
        <Field id="companyName" name="companyName" label="Company" autoComplete="organization" maxLength={200} required />
        <Field id="companyWebsite" name="companyWebsite" label="Company website (optional)" placeholder="yourcompany.com" />
        <div className="grid gap-4 sm:grid-cols-2">
          <Field id="phone" name="phone" type="tel" label="Phone (optional)" autoComplete="tel" />
          <Field id="country" name="country" label="Country (optional)" placeholder="CA" maxLength={2} />
        </div>
        <div className="flex items-start gap-2">
          <input id="acceptTerms" name="acceptTerms" type="checkbox" className="mt-1 size-4" />
          <Label htmlFor="acceptTerms" className="text-sm font-normal leading-snug">
            I accept PakFactory&apos;s Terms of Service and Privacy Policy.
          </Label>
        </div>
        {state.error ? (
          <p role="alert" className="text-sm text-destructive">
            {state.error}
          </p>
        ) : null}
        <Button type="submit" className="w-fit px-6" disabled={pending}>
          {pending ? "Saving…" : "Continue"}
        </Button>
      </form>
    </section>
  );
}

function Field({ label, id, ...input }: InputHTMLAttributes<HTMLInputElement> & { label: string; id: string }) {
  return (
    <div className="flex flex-col gap-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} {...input} />
    </div>
  );
}
