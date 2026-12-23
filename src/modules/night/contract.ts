import { z } from "zod";

/** One job is one file with up to three SonarQube issues. */
export const jobStates = [
  "queued",
  "running",
  "ready",
  "needs_you",
  "skipped",
] as const;

export const stepNames = [
  "brief",
  "fix",
  "judge",
  "review",
  "pr",
  "gate",
] as const;

export const maxTries = 3;

/** One record of `state/queue.json`. */
export const nightJobSchema = z.object({
  id: z.string(),
  file: z.string(),
  issues: z.array(z.string()),
  state: z.enum(jobStates),
  step: z.enum(stepNames).nullable(),
  try: z.number().int().min(1),
  branch: z.string(),
  pr: z.number().int().nullable(),
  sha: z.string().nullable(),
  brief: z.string().nullable(),
  fixerSession: z.string().nullable(),
  lastError: z.string().nullable(),
  tokens: z.number().int().min(0),
});

/** One line of `state/run.jsonl`. */
export const logLineSchema = z.object({
  t: z.iso.datetime(),
  job: z.string().nullable(),
  agent: z.string(),
  step: z.string(),
  message: z.string(),
});

/** `state/night.json`. */
export const nightSchema = z.object({
  repo: z.string(),
  startedAt: z.iso.datetime(),
  endsAt: z.iso.datetime(),
});

export const sonarIssueSchema = z.object({
  key: z.string(),
  rule: z.string(),
  file: z.string(),
  line: z.number().int().nullable(),
  message: z.string(),
  type: z.enum(["BUG", "VULNERABILITY", "CODE_SMELL"]),
  severity: z.string(),
});

export type NightJob = z.infer<typeof nightJobSchema>;
export type StepName = (typeof stepNames)[number];
export type LogLine = z.infer<typeof logLineSchema>;
export type Night = z.infer<typeof nightSchema>;
export type SonarIssue = z.infer<typeof sonarIssueSchema>;
