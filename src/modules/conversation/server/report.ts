import "server-only";
import { newId } from "@/shared/server";
import type { ChatModel } from "../contract";
import { loadWork } from "./crew";
import { reportsPrompt } from "./crew-prompt";
import { closing } from "./dispatch";
import { readMessages } from "./history";
import { alive } from "./live";
import { mainStream, mayHandOver } from "./main-reply";
import { endOf, isReplying, reportMark, startReply } from "./replies";
import type { Outcome } from "./thread-run";

type Batch = { userId: string; model?: ChatModel; outcomes: Outcome[] };

export const reports = alive("reports", () => new Map<string, Batch[]>());
const draining = alive("draining", () => new Set<string>());

/**
 * One message of the main agent per handoff, written by itself once the main
 * agent is free.
 */
export function queueReport(taskId: string, batch: Batch) {
  // Whoever stopped all of it was looking, so there is nothing to tell.
  const isNews = batch.outcomes.some(({ state }) => state !== "stopped");
  if (closing.has(taskId) || !isNews) return;
  reports.set(taskId, [...(reports.get(taskId) ?? []), batch]);
  if (!draining.has(taskId)) void drain(taskId);
}

async function drain(taskId: string) {
  draining.add(taskId);
  try {
    for (;;) {
      await idle(taskId);
      const batch = reports.get(taskId)?.shift();
      if (!batch) break;
      await report(taskId, batch).catch(console.error);
    }
  } finally {
    draining.delete(taskId);
    if (!reports.get(taskId)?.length) reports.delete(taskId);
  }
}

/** Also lets a waiting message of the user go first. */
async function idle(taskId: string) {
  do {
    await endOf(taskId);
    await new Promise((resolve) => setTimeout(resolve));
  } while (isReplying(taskId));
}

async function report(taskId: string, batch: Batch) {
  const { userId, model, outcomes } = batch;
  const id = `${reportMark}${newId()}`;
  const response = await startReply(taskId, id, async (signal) => {
    const [work, history] = await Promise.all([
      loadWork(taskId, model),
      readMessages(taskId),
    ]);
    return mainStream({
      work,
      userId,
      model,
      history,
      signal,
      prompt: reportsPrompt(outcomes, mayHandOver(taskId)),
      after: (next) => queueReport(taskId, { userId, model, outcomes: next }),
      onEnd({ isPreempted }) {
        if (!isPreempted) return;
        reports.set(taskId, [batch, ...(reports.get(taskId) ?? [])]);
      },
    });
  });
  await response.body?.cancel();
}
