import { z } from "zod";
import type { AgentTag } from "@/modules/agents/contract";

/** `idle` is a plain conversation. The rest are the states of a night job. */
export const taskStates = [
  "idle",
  "queued",
  "running",
  "ready",
  "needs_you",
  "skipped",
] as const;

export const jobSteps = [
  "brief",
  "fix",
  "judge",
  "review",
  "pr",
  "gate",
] as const;

/** Night-run facts. Only the engine writes these. */
export const jobSchema = z.object({
  file: z.string(),
  issues: z.array(z.string()),
  step: z.enum(jobSteps).nullable(),
  try: z.number().int().min(1),
  branch: z.string(),
  pr: z.number().int().nullable(),
  lastError: z.string().nullable(),
});

export const taskSchema = z.object({
  id: z.string(),
  projectId: z.string(),
  title: z.string(),
  state: z.enum(taskStates),
  /** Last message as one line of plain text, or an empty string. */
  preview: z.string(),
  unread: z.boolean(),
  settledAt: z.iso.datetime().nullable(),
  job: jobSchema.nullable(),
  createdAt: z.iso.datetime(),
  updatedAt: z.iso.datetime(),
});

export const createTaskSchema = z.object({
  projectId: z.string().min(1),
  title: z.string().trim().min(1).max(120),
});

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(1).max(120),
    unread: z.boolean(),
    settled: z.boolean(),
  })
  .partial();

export const listTasksSchema = z.object({
  projectId: z.string().optional(),
});

export type Task = z.infer<typeof taskSchema> & {
  /** An agent at work on it in the background. Not stored. */
  working?: AgentTag;
};
export type TaskState = Task["state"];
export type Job = z.infer<typeof jobSchema>;
export type JobStep = (typeof jobSteps)[number];
export type CreateTask = z.infer<typeof createTaskSchema>;
export type UpdateTask = z.infer<typeof updateTaskSchema>;
