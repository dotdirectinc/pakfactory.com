"use client";

import { useActionState, type ReactNode } from "react";
import Link from "next/link";
import { Button } from "@pakfactory/ui/components/button";
import { Input } from "@pakfactory/ui/components/input";
import { Label } from "@pakfactory/ui/components/label";
import type { ActionState } from "@/lib/auth/actions";

export type AuthField = {
  name: string;
  label: string;
  type?: "email" | "password" | "text";
  autoComplete?: string;
  defaultValue?: string;
  inputMode?: "numeric";
  hint?: string;
};

type AuthActionFormProps = {
  title: string;
  subtitle?: ReactNode;
  fields: AuthField[];
  submitLabel: string;
  pendingLabel: string;
  action: (state: ActionState, form: FormData) => Promise<ActionState>;
  /** A second action on the same fields, for example "Resend code". */
  secondary?: { label: string; action: (state: ActionState, form: FormData) => Promise<ActionState> };
  footer?: { text: string; linkLabel: string; href: string };
};

/** One form for the email-code steps of sign-in (sign up, verify, forgot and reset password). */
export function AuthActionForm({
  title,
  subtitle,
  fields,
  submitLabel,
  pendingLabel,
  action,
  secondary,
  footer,
}: AuthActionFormProps) {
  const [state, formAction, pending] = useActionState(action, {});
  const [secondaryState, secondaryAction, secondaryPending] = useActionState(
    secondary?.action ?? (async (s: ActionState) => s),
    {},
  );
  const error = state.error ?? secondaryState.error;
  const notice = secondaryState.notice ?? state.notice;

  return (
    <div className="flex w-full max-w-sm flex-col gap-6">
      <div className="flex flex-col gap-2 text-center">
        <h1 className="text-2xl font-bold tracking-tight sm:text-3xl">{title}</h1>
        {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
      </div>
      <form action={formAction} className="flex flex-col gap-4">
        {fields.map((field) => (
          <div key={field.name} className="flex flex-col gap-2">
            <Label htmlFor={field.name}>{field.label}</Label>
            <Input
              id={field.name}
              name={field.name}
              type={field.type ?? "text"}
              autoComplete={field.autoComplete}
              inputMode={field.inputMode}
              defaultValue={state.email && field.name === "email" ? state.email : field.defaultValue}
              className="h-11 rounded-sm bg-background text-sm"
              required
            />
            {field.hint ? <p className="text-xs text-muted-foreground">{field.hint}</p> : null}
          </div>
        ))}
        {error ? (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        ) : null}
        {notice ? (
          <p role="status" className="text-sm text-muted-foreground">
            {notice}
          </p>
        ) : null}
        <Button type="submit" className="h-11 w-full" disabled={pending || secondaryPending}>
          {pending ? pendingLabel : submitLabel}
        </Button>
        {secondary ? (
          <Button
            type="submit"
            variant="ghost"
            formAction={secondaryAction}
            formNoValidate
            className="w-full"
            disabled={pending || secondaryPending}
          >
            {secondary.label}
          </Button>
        ) : null}
      </form>
      {footer ? (
        <p className="text-center text-sm text-muted-foreground">
          {footer.text}{" "}
          <Link href={footer.href} className="font-medium text-foreground underline underline-offset-4">
            {footer.linkLabel}
          </Link>
        </p>
      ) : null}
    </div>
  );
}
