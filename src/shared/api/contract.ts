import { z } from "zod";

export const API_BASE = "/api/v1";

export const errorCodes = [
  "invalid_request",
  "unauthorized",
  "not_found",
  "conflict",
  "rate_limited",
  "model_not_configured",
  "internal",
] as const;

export const apiErrorSchema = z.object({
  error: z.object({
    code: z.enum(errorCodes),
    message: z.string(),
    details: z.unknown().optional(),
  }),
});

export type ErrorCode = (typeof errorCodes)[number];
export type ApiErrorBody = z.infer<typeof apiErrorSchema>;
/** Every successful JSON response is `{ data }`. */
export type ApiData<T> = { data: T };
