import "server-only";
import type { AgentTag } from "@/modules/agents/contract";
import type { CrewMember } from "@/modules/agents/server";
import type { ChatModel, MokuMessage, Thread, ThreadState } from "../contract";
import { loadWork } from "./crew";
import { saveUserMessage } from "./history";
import { joinLane } from "./lanes";
import { tellSender } from "./news";
import { endOf, isReplying, startReply } from "./replies";
import { replyStream } from "./reply";
import { tagOf } from "./tag";
import { workOn } from "./thread-work";
import { type Run, reportIn, runs, setThread, thoughts } from "./threads";

export type ThreadJob = {
  thread: Thread;
  agent: CrewMember;
  question: MokuMessage;
  userId: string;
  model?: ChatModel;
  writes: boolean;
  /** Writers it has to wait for. */
  after?: Promise<unknown>;
  /** The main agent reports on it, so it is not news by itself. */
  isHandedOver: boolean;
};

/** How one run of a thread ended. */
export type Outcome = {
  agent: AgentTag;
  task: string;
  state: ThreadState;
  text: string;
};

/**
 * Runs one reply of a thread in the background. It joins the line of writers
 * at once, so the order of calls is the order of work.
 */
export function runThread(job: ThreadJob) {
  const { thread, agent, question } = job;
  const lane = job.writes ? joinLane(thread.taskId) : undefined;
  const stop = new AbortController();
  const ended = Promise.withResolvers<Outcome>();
  const run: Run = {
    taskId: thread.taskId,
    agent: tagOf(agent),
    stop,
    done: ended.promise,
  };
  runs.set(thread.id, (runs.get(thread.id) ?? new Set()).add(run));
  const leave = (state: ThreadState, text = "") => {
    lane?.leave();
    const own = runs.get(thread.id);
    own?.delete(run);
    if (!own?.size) runs.delete(thread.id);
    ended.resolve({ agent: run.agent, task: thread.task, state, text });
  };
  const settle = async (state: ThreadState, text?: string) => {
    thoughts.delete(thread.id);
    const endedAt = new Date().toISOString();
    await setThread(thread, { state, endedAt }).catch(console.error);
    leave(state, text);
  };

  const start = async () => {
    const conversation = { id: thread.id, taskId: thread.taskId };
    const history = await saveUserMessage(conversation, question);
    if (!isReplying(thread.id)) {
      await setThread(thread, { state: "queued", endedAt: undefined });
    }
    const stopped = aborted(stop.signal);
    while (isReplying(thread.id) && !stop.signal.aborted) {
      await Promise.race([endOf(thread.id), stopped]);
    }
    if (stop.signal.aborted) return void (await settle("stopped"));
    let isStarted = false;
    // Nothing may be awaited between the check above and this.
    const response = await startReply(
      thread.id,
      question.id,
      async (signal) => {
        isStarted = true;
        return replyStream({
          conversation,
          questionId: question.id,
          agent: tagOf(agent),
          signal,
          work: (scribe) =>
            workOn({ job, history, lane: lane?.ready, scribe, signal }),
          async onEnd({ reply, failure, isStopped }) {
            const text = reportIn(reply);
            const state = isStopped
              ? "stopped"
              : failure || !text
                ? "failed"
                : "done";
            if (!job.isHandedOver && !isStopped) {
              await tell(job, reply, failure);
            }
            await settle(state, text || failure);
          },
        });
      },
    );
    if (!isStarted) leave("done");
    return response;
  };

  const response = start().catch(async (error) => {
    await settle("failed");
    throw error;
  });
  return { response, outcome: ended.promise };
}

async function tell(job: ThreadJob, reply: MokuMessage, failure?: string) {
  const { thread, userId, agent } = job;
  const { task, project } = await loadWork(thread.taskId, job.model);
  const outcome = { task, project, agent: tagOf(agent), reply, failure };
  await tellSender(userId, { ...outcome, threadId: thread.id });
}

export const aborted = (signal: AbortSignal) =>
  new Promise<void>((resolve) => {
    if (signal.aborted) resolve();
    else signal.addEventListener("abort", () => resolve(), { once: true });
  });
