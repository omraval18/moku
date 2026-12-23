import { z } from "zod";

export const projectColors = [
  "blue",
  "orange",
  "purple",
  "lime",
  "rose",
  "cyan",
  "yellow",
] as const;

export const projectSchema = z.object({
  id: z.string(),
  name: z.string(),
  /** GitHub `owner/name`. */
  repo: z.string(),
  /** A project color. Older projects hold another word, which maps to one. */
  avatar: z.string(),
  createdAt: z.iso.datetime(),
});

export const createProjectSchema = z.object({
  name: z.string().trim().min(1).max(60),
  repo: z
    .string()
    .trim()
    .regex(/^[\w.-]+\/[\w.-]+$/, "Use the form owner/name"),
  avatar: z.string().min(1).optional(),
});

export type ProjectColor = (typeof projectColors)[number];
export type Project = z.infer<typeof projectSchema>;
export type CreateProject = z.infer<typeof createProjectSchema>;
