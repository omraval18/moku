import "server-only";
import type { AgentTag } from "@/modules/agents/contract";
import { getTask } from "@/modules/tasks/server";
import { AppError, jsonFile, newId } from "@/shared/server";
import { isActive, type MokuMessage, type Thread } from "../contract";
import { readMessages } from "./history";
import { alive } from "./live";
import { textOf } from "./preview";
import { stopReply } from "./replies";

export type Run = {
  taskId: string;
  agent: AgentTag;
  stop: AbortController;
  done: Promise<unknown>;
};
/** The runs of each thread, the running one and those waiting for it. */
export const runs = alive("runs", () => new Map<string, Set<Run>>());
/** What a working thread is doing right now. */
export const thoughts = alive("thoughts", () => new Map<string, string>());

const threads = (taskId: string) => jsonFile<Thread[]>(["threads", taskId], []);

export async function readThreads(taskId: string): Promise<Thread[]> {
  const all = await threads(taskId).read();
  return all.map((thread) => {
    // Nothing runs it, so Moku restarted in the middle.
    if (isActive(thread) && !runs.has(thread.id)) {
      return { ...thread, state: "stopped" };
    }
    return { ...thread, thought: thoughts.get(thread.id) };
  });
}

export async function getThread(taskId: string, threadId: string) {
  await getTask(taskId);
  const found = (await readThreads(taskId)).find(({ id }) => id === threadId);
  if (!found) throw new AppError("not_found", "Thread not found");
  return found;
}

export async function createThread(
  taskId: string,
  fields: Pick<Thread, "agent" | "task" | "writes">,
): Promise<Thread> {
  const id = newId();
  const all = await threads(taskId).update((current) => [
    ...current,
    {
      ...fields,
      id,
      taskId,
      number: (current.at(-1)?.number ?? 0) + 1,
      state: "queued",
      startedAt: new Date().toISOString(),
    },
  ]);
  return all.find((thread) => thread.id === id) as Thread;
}

export const setThread = ({ taskId, id }: Thread, patch: Partial<Thread>) =>
  threads(taskId).update((all) =>
    all.map((thread) => (thread.id === id ? { ...thread, ...patch } : thread)),
  );

export const removeThreads = (taskId: string) => threads(taskId).remove();

/** What an agent reported: its words after its last step. */
export function reportIn(reply: MokuMessage) {
  const last = reply.parts.findLastIndex(({ type }) => type === "data-step");
  const after = { ...reply, parts: reply.parts.slice(last + 1) };
  return (textOf(after).trim() || textOf(reply).trim()).slice(-4_000);
}

export async function reportOf(threadId: string) {
  const reply = (await readMessages(threadId)).at(-1);
  return reply?.role === "assistant" ? reportIn(reply) : "";
}

/** Stops a thread, also one that still waits, and waits until it is saved. */
export async function stopRuns(threadId: string) {
  const own = [...(runs.get(threadId) ?? [])];
  for (const run of own) run.stop.abort();
  await stopReply(threadId);
  await Promise.all(own.map(({ done }) => done));
}
