import type { NightJob } from "@/modules/night/contract";

/** A job for the kill test, which needs no real file. */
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
