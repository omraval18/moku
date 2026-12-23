import "server-only";
import type { AgentTag } from "@/modules/agents/contract";
import { getTask } from "@/modules/tasks/server";
import { AppError } from "@/shared/server";
import type { MokuMessage, ThreadList } from "../contract";
import { loadWork } from "./crew";
import { readMessages } from "./history";
import { rounds } from "./main-reply";
import type { SendMessage } from "./message-schema";
import { isReplying, joinReply, questionOf } from "./replies";
import { modelFor } from "./say";
import { runThread } from "./thread-run";
import { getThread, readThreads, runs, stopRuns } from "./threads";

export async function listThreads(taskId: string): Promise<ThreadList> {
  await getTask(taskId);
  const [threads, messages] = await Promise.all([
    readThreads(taskId),
    readMessages(taskId),
  ]);
  const lastId = messages.at(-1)?.id ?? null;
  return { threads, isReplying: isReplying(taskId), lastId };
}

export async function listThreadMessages(taskId: string, threadId: string) {
  await getThread(taskId, threadId);
  return readMessages(threadId);
}

/** The user writes to a thread's agent. */
export async function sendToThread(
  taskId: string,
  threadId: string,
  { message, model }: SendMessage,
  userId: string,
) {
  const thread = await getThread(taskId, threadId);
  const running = questionOf(thread.id);
  if (running === message.id) return joinReply(thread.id);
  if (running) {
    throw new AppError("conflict", `${thread.agent.name} is still working`);
  }
  const work = await loadWork(taskId, model);
  const crew = [work.main, ...work.subagents];
  const agent = crew.find(({ id }) => id === thread.agent.id);
  if (!agent) {
    throw new AppError("conflict", "This agent is no longer in the crew");
  }
  // Without a model nothing is stored.
  await modelFor(agent, model);
  const writes = (await work.place()).canWrite(agent);
  rounds.delete(taskId);
  const createdAt = new Date().toISOString();
  const question: MokuMessage = { ...message, metadata: { createdAt } };
  const job = { thread, agent, question, userId, model, writes };
  return runThread({ ...job, isHandedOver: false }).response;
}

export async function joinThread(taskId: string, threadId: string) {
  await getThread(taskId, threadId);
  return joinReply(threadId);
}

export async function stopThread(taskId: string, threadId: string) {
  await getThread(taskId, threadId);
  await stopRuns(threadId);
}

/** The tasks a thread works on, with one of the agents at it. */
export function workingTasks() {
  const tasks = new Map<string, AgentTag>();
  for (const own of runs.values()) {
    for (const { taskId, agent } of own) {
      // The first one works, the others may still wait.
      if (!tasks.has(taskId)) tasks.set(taskId, agent);
    }
  }
  return tasks;
}
