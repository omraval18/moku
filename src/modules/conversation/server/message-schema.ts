import { z } from "zod";
import { planModelSchema } from "@/modules/accounts/contract";

const maxCharacters = 16_000;

const textPartSchema = z.object({ type: z.literal("text"), text: z.string() });

/** Accepts only what a user may send. Unknown fields are dropped. */
export const sendMessageSchema = z.object({
  model: planModelSchema.pick({ provider: true, id: true }).optional(),
  message: z.object({
    id: z.string().min(1).max(128),
    role: z.literal("user"),
    parts: z
      .array(textPartSchema)
      .min(1)
      .max(20)
      .refine((parts) => parts.some(({ text }) => text.trim()), {
        error: "The message is empty",
      })
      .refine((parts) => lengthOf(parts) <= maxCharacters, {
        error: `Keep the message under ${maxCharacters} characters`,
      }),
  }),
});

export type SendMessage = z.infer<typeof sendMessageSchema>;

const lengthOf = (parts: { text: string }[]) =>
  parts.reduce((total, { text }) => total + text.length, 0);
