"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import {
  useForm,
  type FieldValues,
  type UseFormProps,
  type UseFormReturn,
} from "react-hook-form";
import type { z } from "zod";

/**
 * Shared workspace form hook: wires `react-hook-form` to a Zod schema with `mode: "onBlur"`.
 * Every workspace form uses this hook alongside `@pakfactory/ui/components/form`.
 */
export function useZodForm<
  TInput extends FieldValues,
  TOutput extends FieldValues = TInput,
>(
  schema: z.ZodType<TOutput, TInput>,
  options: Omit<UseFormProps<TInput, unknown, TOutput>, "resolver">,
): UseFormReturn<TInput, unknown, TOutput> {
  return useForm<TInput, unknown, TOutput>({
    mode: "onBlur",
    ...options,
    resolver: zodResolver(schema),
  });
}
