import { z } from "zod";

/**
 * The plans a user can connect. The sign-in and the tokens belong to Tirion and
 * to Grok Build, the program that Cursor plans work with.
 */
export const providers = ["chatgpt", "cursor"] as const;

export const planNames: Record<Provider, string> = {
  chatgpt: "ChatGPT",
  cursor: "Cursor and Grok",
};

export const accountSchema = z.object({
  provider: z.enum(providers),
  /** `unavailable`: its program is missing. */
  status: z.enum(["unavailable", "signed_out", "pending", "connected"]),
  /** Safe to show, such as the plan name. Never a token. */
  label: z.string().nullable(),
  /** What the user must do next, when `status` is not `connected`. */
  hint: z.string().nullable(),
});

/** The user opens `url` before `expiresAt`, and enters `code` when there is one. */
export const deviceLoginSchema = z.object({
  url: z.url(),
  code: z.string().nullable(),
  expiresAt: z.iso.datetime(),
});

/** What agents with a model of their own and the night engine work with. */
export const nightProvider: Provider = "chatgpt";

/** A model that a connected plan offers. */
export const planModelSchema = z.object({
  provider: z.enum(providers),
  id: z.string().min(1).max(128),
  name: z.string(),
});

export type Provider = (typeof providers)[number];
export type Account = z.infer<typeof accountSchema>;
export type DeviceLogin = z.infer<typeof deviceLoginSchema>;
export type PlanModel = z.infer<typeof planModelSchema>;
