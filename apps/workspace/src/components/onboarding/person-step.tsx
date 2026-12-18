"use client";

import Image from "next/image";
import { ArrowRight, Pencil } from "lucide-react";
import { useWatch, type UseFormReturn } from "react-hook-form";
import { Button } from "@pakfactory/ui/components/button";
import { Checkbox } from "@pakfactory/ui/components/checkbox";
import {
  Form,
  FormControl,
  FormField,
  FormItem,
  FormLabel,
  FormMessage,
} from "@pakfactory/ui/components/form";
import { Input } from "@pakfactory/ui/components/input";
import { AUTH_LINKS } from "@/lib/copy/auth";
import { ONBOARDING_COPY } from "@/lib/copy/onboarding";
import type { ProfileSetupValues } from "@/lib/onboarding/schema";

function initialsFrom(firstName: string, lastName: string): string {
  const first = firstName.trim().charAt(0);
  const last = lastName.trim().charAt(0);
  return `${first}${last}`.toUpperCase();
}

type PersonStepProps = {
  form: UseFormReturn<ProfileSetupValues>;
  askCompany: boolean;
  pending: boolean;
  error: string | null;
  onSubmit: (values: ProfileSetupValues) => void;
};

/**
 * Step 1 of set-up: the person, an optional phone (and optional company name). No API calls — the controller submits.
 */
export function PersonStep({ form, askCompany, pending, error, onSubmit }: PersonStepProps) {
  const [firstName = "", lastName = "", noCompany = false] = useWatch({
    control: form.control,
    name: ["firstName", "lastName", "noCompany"],
  });
  const initials = initialsFrom(firstName, lastName);

  return (
    <section className="flex w-full flex-col gap-6">
      <div className="flex flex-col items-center gap-4 text-center">
        <div aria-hidden="true" className="relative">
          <div className="flex size-28 items-center justify-center overflow-hidden rounded-full border border-border bg-background p-2">
            <div className="relative size-full">
              <Image
                src="/avatar.png"
                alt=""
                width={112}
                height={112}
                className="size-full object-contain"
                priority
              />
              {initials ? (
                <span
                  className={
                    initials.length > 1
                      ? "pointer-events-none absolute top-[44%] left-[65%] flex h-[25%] w-[31%] items-center justify-center select-none text-[12px] font-bold tracking-tight text-[#5c3a1e]/85 mix-blend-multiply [transform:perspective(80px)_rotateY(-24deg)_skewY(2deg)]"
                      : "pointer-events-none absolute top-[44%] left-[65%] flex h-[25%] w-[31%] items-center justify-center select-none text-[15px] font-bold tracking-tight text-[#5c3a1e]/85 mix-blend-multiply [transform:perspective(80px)_rotateY(-24deg)_skewY(2deg)]"
                  }
                >
                  {initials}
                </span>
              ) : null}
            </div>
          </div>
          <span className="absolute right-1 bottom-1 flex size-7 items-center justify-center rounded-full bg-foreground text-background ring-2 ring-background">
            <Pencil className="size-3.5" />
          </span>
        </div>
        <div className="flex flex-col gap-2">
          <h1 className="text-2xl font-semibold tracking-tight">{ONBOARDING_COPY.title}</h1>
          <p className="text-sm text-muted-foreground">{ONBOARDING_COPY.subtitle}</p>
        </div>
      </div>

      <Form {...form}>
        <form onSubmit={form.handleSubmit(onSubmit)} noValidate className="flex flex-col gap-6">
          <div className="flex flex-col gap-4">
            <div className="grid items-start gap-4 sm:grid-cols-2">
              <FormField
                control={form.control}
                name="firstName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>First name</FormLabel>
                    <FormControl>
                      <Input autoComplete="given-name" maxLength={100} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
              <FormField
                control={form.control}
                name="lastName"
                render={({ field }) => (
                  <FormItem>
                    <FormLabel>Last name</FormLabel>
                    <FormControl>
                      <Input autoComplete="family-name" maxLength={100} {...field} />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            </div>

            <FormField
              control={form.control}
              name="phone"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>{ONBOARDING_COPY.phone}</FormLabel>
                  <FormControl>
                    <Input type="tel" autoComplete="tel" maxLength={30} {...field} />
                  </FormControl>
                  <FormMessage />
                </FormItem>
              )}
            />

            {askCompany ? (
              <FormField
                control={form.control}
                name="companyName"
                render={({ field }) => (
                  <FormItem>
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <FormLabel>{ONBOARDING_COPY.company}</FormLabel>
                      <FormField
                        control={form.control}
                        name="noCompany"
                        render={({ field: noCompanyField }) => (
                          <FormItem className="flex items-center gap-2">
                            <FormControl>
                              <Checkbox
                                checked={noCompanyField.value}
                                onCheckedChange={(checked) => {
                                  noCompanyField.onChange(checked === true);
                                  form.clearErrors("companyName");
                                }}
                              />
                            </FormControl>
                            <FormLabel className="text-xs font-normal text-muted-foreground">
                              {ONBOARDING_COPY.noCompany}
                            </FormLabel>
                          </FormItem>
                        )}
                      />
                    </div>
                    <FormControl>
                      {/* A name typed before the tick is hidden, not lost: it comes back when they untick. */}
                      <Input
                        autoComplete="organization"
                        maxLength={200}
                        {...field}
                        value={noCompany ? "" : field.value}
                        disabled={noCompany}
                      />
                    </FormControl>
                    <FormMessage />
                  </FormItem>
                )}
              />
            ) : null}
          </div>

          <div className="flex flex-col gap-4 pt-2">
            <FormField
              control={form.control}
              name="acceptTerms"
              render={({ field }) => (
                <FormItem>
                  <div className="flex items-start gap-2">
                    <FormControl>
                      <Checkbox
                        checked={field.value}
                        onCheckedChange={(checked) => field.onChange(checked === true)}
                        className="mt-1"
                      />
                    </FormControl>
                    <FormLabel className="block text-sm font-normal leading-snug">
                      I accept PakFactory&apos;s{" "}
                      <a
                        href={AUTH_LINKS.terms}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-4 hover:text-foreground"
                      >
                        Terms of Service
                      </a>{" "}
                      and{" "}
                      <a
                        href={AUTH_LINKS.privacy}
                        target="_blank"
                        rel="noreferrer"
                        className="underline underline-offset-4 hover:text-foreground"
                      >
                        Privacy Policy
                      </a>
                      .
                    </FormLabel>
                  </div>
                  <FormMessage />
                </FormItem>
              )}
            />

            {error ? (
              <p role="alert" className="text-sm text-destructive">
                {error}
              </p>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={pending}>
              {pending ? ONBOARDING_COPY.saving : noCompany ? ONBOARDING_COPY.submit : ONBOARDING_COPY.next}
              {pending ? null : <ArrowRight className="size-4" />}
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}
