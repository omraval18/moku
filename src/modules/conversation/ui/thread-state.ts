import type { Thread, ThreadState } from "../contract";

export const stateNames: Record<ThreadState, string> = {
  queued: "Waiting",
  working: "Working…",
  done: "Done",
  failed: "Did not finish",
  stopped: "Stopped",
};

/** What it is doing, or how it ended. */
export const nowOf = ({ state, thought }: Thread) =>
  (state === "working" && thought) || stateNames[state];
