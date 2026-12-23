"use client";

import type { UseMutationResult } from "@tanstack/react-query";
import { useState } from "react";
import { type ZodType, z } from "zod";
import { enterApp } from "../client";
import type { User } from "../contract";
import { useReact } from "./reaction";

const cheerMs = 700;

/** Checks the input, sends it and tells the crew how it went. */
export function useForm<T extends Record<string, unknown>>(
  schema: ZodType<T>,
  empty: { [K in keyof T]-?: string },
  request: UseMutationResult<User, Error, T>,
) {
  const react = useReact();
  const [values, setValues] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof T, string>>>({});

  const submit = () => {
    const result = schema.safeParse(values);
    if (!result.success) {
      const { fieldErrors } = z.flattenError(result.error);
      const first = Object.entries(fieldErrors as Record<string, string[]>);
      setErrors(
        Object.fromEntries(
          first.map(([name, [text]]) => [name, text]),
        ) as never,
      );
      react("upset");
      return false;
    }
    request.mutate(result.data, {
      onError: () => react("upset"),
      onSuccess: () => {
        react("cheering");
        setTimeout(enterApp, cheerMs);
      },
    });
    return true;
  };

  /** What a `TextField` needs to know about its value. */
  const field = <K extends keyof T & string>(name: K) => ({
    name,
    value: values[name],
    error: errors[name],
    onChange: (value: string) => {
      setValues((current) => ({ ...current, [name]: value }));
      setErrors((current) => ({ ...current, [name]: undefined }));
      if (request.isError) request.reset();
    },
  });

  return {
    field,
    submit,
    // Stays busy until the app opens.
    isBusy: request.isPending || request.isSuccess,
    error: request.error?.message,
  };
}
