import "server-only";
import type { AgentTag } from "@/modules/agents/contract";
import type { CrewMember } from "@/modules/agents/server";
import { newId } from "@/shared/server";
import type { ChatModel, MokuMessage, Thread, ThreadRef } from "../contract";
import { alive } from "./live";
import { tagOf } from "./tag";
import { runThread, type ThreadJob } from "./thread-run";
import { createThread, setThread } from "./threads";
import type { Workplace } from "./workplace";

/** Tasks that are being deleted start nothing new. */
export const closing = alive("closing", () => new Set<string>());

export type Order = {
  agent: CrewMember;
  text: string;
  /** Goes on in this one instead of a new one. */
  thread?: Thread;
};

type Context = {
  taskId: string;
  userId: string;
  model?: ChatModel;
  place: Workplace;
  /** The main agent, when the words are its own. */
  from?: AgentTag;
  onThread: (ref: ThreadRef) => void;
};

/**
 * Starts one run per order. Those that may write go one after another, and
 * the others wait for them, so they look at finished work.
 */
export async function startThreads(context: Context, orders: Order[]) {
  const { taskId, userId, model, place, from } = context;
  if (closing.has(taskId)) return [];
  const jobs: ThreadJob[] = [];
  for (const { agent, text, thread: known } of orders) {
    const writes = place.canWrite(agent);
    const task = titleOf(text);
    const fields = { agent: tagOf(agent), task, writes };
    // One that goes on is now about what it was just asked.
    if (known) await setThread(known, { task, writes });
    const thread = known
      ? { ...known, task, writes }
      : await createThread(taskId, fields);
    const { id, number } = thread;
    context.onThread({ id, number, agent: fields.agent, task });
    const question: MokuMessage = {
      id: newId(),
      role: "user",
      metadata: { createdAt: new Date().toISOString(), agent: from },
      parts: [{ type: "text", text }],
    };
    const job = { thread, agent, question, userId, model, writes };
    jobs.push({ ...job, isHandedOver: Boolean(from) });
  }
  const start = (job: ThreadJob) => {
    const { response, outcome } = runThread(job);
    // No page reads it here. Whoever opens the thread joins it.
    response.then((reply) => reply?.body?.cancel()).catch(console.error);
    return outcome;
  };
  const writers = jobs.filter(({ writes }) => writes).map(start);
  const after = writers.length ? Promise.all(writers) : undefined;
  const readers = jobs
    .filter(({ writes }) => !writes)
    .map((job) => start({ ...job, after }));
  return [...writers, ...readers];
}

/** One line, without the names it was addressed to. */
const titleOf = (text: string) =>
  text
    .replace(/^(@\S+[\s,:]+)+/, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
