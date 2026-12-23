import "server-only";
import type { CrewMember } from "@/modules/agents/server";
import type { MokuMessage } from "../contract";
import { mentionedIn } from "./actions";
import { loadWork } from "./crew";
import { startThreads } from "./dispatch";
import { saveUserMessage } from "./history";
import { mainStream, rounds } from "./main-reply";
import type { SendMessage } from "./message-schema";
import { textOf } from "./preview";
import { preemptReport, startReply } from "./replies";
import { replyStream } from "./reply";
import { queueReport } from "./report";
import { modelFor } from "./say";
import { readThreads, runs } from "./threads";

/**
 * Stores the message and streams the reply, which is written to its end even
 * when nobody reads it. `stopReply` ends it early and keeps the text.
 */
export function sendMessage(
  taskId: string,
  input: SendMessage,
  userId: string,
) {
  preemptReport(taskId);
  return startReply(taskId, input.message.id, (signal) =>
    writeReply(taskId, input, userId, signal),
  );
}

async function writeReply(
  taskId: string,
  { message: incoming, model }: SendMessage,
  userId: string,
  signal: AbortSignal,
) {
  const work = await loadWork(taskId, model);
  const { main, subagents } = work;
  const createdAt = new Date().toISOString();
  const question = { ...incoming, metadata: { createdAt } };
  const mentioned = mentionedIn(textOf(question), [main, ...subagents]);
  const direct = mentioned.includes(main) ? [] : mentioned;
  // Without a model nothing is stored.
  const asked = direct.length ? direct : [main];
  await Promise.all(asked.map((agent) => modelFor(agent, model)));
  const conversation = { id: taskId, taskId };
  const history = await saveUserMessage(conversation, question);
  rounds.delete(taskId);
  const questionId = question.id;

  if (!direct.length) {
    const after: Parameters<typeof mainStream>[0]["after"] = (outcomes) =>
      queueReport(taskId, { userId, model, outcomes });
    const job = { work, userId, model, history, signal, questionId, after };
    return mainStream(job);
  }
  return replyStream({
    conversation,
    questionId,
    signal,
    async work({ onThread }) {
      const orders = await openFor(taskId, direct, question);
      const place = await work.place();
      await startThreads({ taskId, userId, model, place, onThread }, orders);
    },
    onEnd: () => {},
  });
}

/** A named agent goes on in its latest thread, unless that one is busy. */
async function openFor(
  taskId: string,
  agents: CrewMember[],
  question: MokuMessage,
) {
  const threads = await readThreads(taskId);
  const text = textOf(question);
  return agents.map((agent) => {
    const latest = threads.findLast((t) => t.agent.id === agent.id);
    const thread = latest && !runs.has(latest.id) ? latest : undefined;
    return { agent, text, thread };
  });
}
