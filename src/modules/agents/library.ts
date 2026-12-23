import { z } from "zod";

/** The open skill directory that skills can be added from. */
export const libraryUrl = "https://skills.sh";

/** `owner/repo/skill`, as in the address of a skill's page. */
export const libraryIdSchema = z
  .string()
  .regex(
    /^(?!\.)[\w.-]+\/(?!\.)[\w.-]+\/(?!\.)[\w.-]+$/,
    "Not a skills.sh skill",
  );

export const searchLibrarySchema = z.object({
  q: z.string().trim().min(2).max(100),
});
export const libraryItemSchema = z.object({ id: libraryIdSchema });
export const addFromLibrarySchema = libraryItemSchema.extend({
  /** From the preview, so what gets added is what the user looked at. */
  hash: z.string().regex(/^[0-9a-f]{64}$/),
});

export type LibraryResult = { id: string; name: string; installs: number };

export const risks = ["safe", "low", "medium", "high", "critical"] as const;
export type Risk = (typeof risks)[number];

export type LibraryPreview = {
  id: string;
  hash: string;
  name: string;
  description: string;
  content: string;
  /** Paths of the linked files that come along. */
  files: string[];
  /** Paths left out: scripts and anything else that is not plain text. */
  skipped: string[];
  ratings: { by: string; risk: Risk }[];
};
export type AddFromLibrary = z.infer<typeof addFromLibrarySchema>;

/** Finds the skill in a pasted skills.sh address or `owner/repo/skill`. */
export function libraryIdIn(text: string): string | undefined {
  const path = text
    .trim()
    .replace(/^(https?:\/\/)?(www\.)?skills\.sh\//i, "")
    .replace(/[?#].*$|\/+$/g, "");
  return libraryIdSchema.safeParse(path).data;
}
