"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import { ArrowRight, Pencil } from "lucide-react";
import { useWatch } from "react-hook-form";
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
import { useZodForm } from "@/lib/forms/use-zod-form";
import { completeProfileAction } from "@/lib/onboarding/actions";
import {
  profileSetupSchema,
  type ProfileSetupValues,
} from "@/lib/onboarding/schema";

function initialsFrom(firstName: string, lastName: string): string {
  const first = firstName.trim().charAt(0);
  const last = lastName.trim().charAt(0);
  return `${first}${last}`.toUpperCase();
}

/**
 * The first-time profile a new buyer completes before the workspace opens (PLAT-134).
 * Only the person: the company is asked when they submit a request (ADR-0016.5 A5.6).
 */
export function ProfileSetupForm() {
  const [serverError, setServerError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const form = useZodForm(profileSetupSchema, {
    defaultValues: {
      firstName: "",
      lastName: "",
      phone: "",
      acceptTerms: false,
    },
  });

  const [firstName = "", lastName = ""] = useWatch({
    control: form.control,
    name: ["firstName", "lastName"],
  });

  const initials = initialsFrom(firstName, lastName);

  function onSubmit(values: ProfileSetupValues) {
    setServerError(null);
    startTransition(async () => {
      const result = await completeProfileAction(values);
      if (result?.error) {
        setServerError(result.error);
      }
    });
  }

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
          <h1 className="text-2xl font-semibold tracking-tight">
            Customize your profile
          </h1>
          <p className="text-sm text-muted-foreground">
            This is how you&apos;ll appear in PakFactory
          </p>
        </div>
      </div>

      <Form {...form}>
        <form
          onSubmit={form.handleSubmit(onSubmit)}
          noValidate
          className="flex flex-col gap-6"
        >
          <div className="flex flex-col gap-4">
            <div className="grid items-start gap-4 sm:grid-cols-2">
            <FormField
              control={form.control}
              name="firstName"
              render={({ field }) => (
                <FormItem>
                  <FormLabel>First name</FormLabel>
                  <FormControl>
                    <Input
                      autoComplete="given-name"
                      maxLength={100}
                      {...field}
                    />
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
                    <Input
                      autoComplete="family-name"
                      maxLength={100}
                      {...field}
                    />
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
                <FormLabel>Phone (optional)</FormLabel>
                <FormControl>
                  <Input type="tel" autoComplete="tel" {...field} />
                </FormControl>
                <FormMessage />
              </FormItem>
            )}
          />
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
                        onCheckedChange={(checked) =>
                          field.onChange(checked === true)
                        }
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

            {serverError ? (
              <p role="alert" className="text-sm text-destructive">
                {serverError}
              </p>
            ) : null}

            <Button type="submit" size="lg" className="w-full" disabled={pending}>
              {pending ? "Saving…" : "Continue"}
              {pending ? null : <ArrowRight className="size-4" />}
            </Button>
          </div>
        </form>
      </Form>
    </section>
  );
}
