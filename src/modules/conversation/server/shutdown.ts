import "server-only";
import { closing } from "./dispatch";
import { alive } from "./live";
import { stopReplies } from "./replies";
import { runs } from "./threads";

/** Enough to save what the agents wrote and changed. */
const savingMs = 5_000;

/**
 * Next waits for open requests before it exits. Agents must not work on in
 * that time, next to those of the server that takes over.
 */
function stopEverything() {
  for (const [, own] of runs) {
    for (const { taskId, stop } of own) {
      closing.add(taskId);
      stop.abort();
    }
  }
  stopReplies();
  // Open pages would keep the old server alive for minutes.
  setTimeout(() => process.exit(0), savingMs);
}

// Dev reloads re-evaluate this module and must not listen twice.
alive("shutdown", () => {
  process.on("SIGTERM", stopEverything);
  process.on("SIGINT", stopEverything);
  return true;
});
