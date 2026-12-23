import { z } from "zod";

/** The plans a user can connect. Tirion owns the sign-in and the tokens. */
export const providers = ["chatgpt"] as const;

export const planNames: Record<Provider, string> = {
  chatgpt: "ChatGPT",
};

export const accountSchema = z.object({
  provider: z.enum(providers),
  /** `unavailable`: Tirion is missing. */
  status: z.enum(["unavailable", "signed_out", "pending", "connected"]),
  /** Safe to show, such as the plan name. Never a token. */
  label: z.string().nullable(),
  /** What the user must do next, when `status` is not `connected`. */
  hint: z.string().nullable(),
});

/** The user opens `url` and enters `code` before `expiresAt`. */
export const deviceLoginSchema = z.object({
  url: z.url(),
  code: z.string(),
  expiresAt: z.iso.datetime(),
});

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
