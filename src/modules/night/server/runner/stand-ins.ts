import { setTimeout as sleep } from "node:timers/promises";
import type { NightJob } from "@/modules/night/contract";
import type { Steps } from "@/modules/night/ports";
import type { FindJobs } from "./night";

const delay = Number(process.env.MOKU_STAND_IN_MS ?? 2000);

const step = (changes?: Partial<NightJob>) => async () => {
  await sleep(delay);
  return { kind: "done" as const, changes };
};

/** Steps that change nothing, until the real ones are wired in. */
export const standInSteps: Steps = {
  brief: step({ brief: "Stand-in brief." }),
  fix: step(),
  judge: step(),
  review: step(),
  pr: step(),
  gate: step(),
};

export const standInJob = (id: string): NightJob => ({
  id,
  file: `${id}.ts`,
  issues: [],
  state: "queued",
  step: null,
  try: 1,
  branch: `moku/${id}`,
  pr: null,
  sha: null,
  brief: null,
  fixerSession: null,
  lastError: null,
  tokens: 0,
});

export const standInJobs: FindJobs = async () =>
  ["stand-in-1", "stand-in-2"].map(standInJob);
