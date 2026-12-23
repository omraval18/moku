import "server-only";
import type { ModelMessage } from "ai";
import type { ChatModel, MokuMessage } from "../contract";
import { act } from "./act";
import { answer } from "./answer";
import { contextFor } from "./context";
import type { loadWork } from "./crew";
import { mainRules } from "./crew-prompt";
import { startThreads } from "./dispatch";
import { helpersOf, ordersFrom } from "./hand-over";
import { alive } from "./live";
import { tellSender } from "./news";
import { type Ended, replyStream } from "./reply";
import { modelFor } from "./say";
import { tagOf } from "./tag";
import type { Outcome } from "./thread-run";

/** Handoffs since the user's last message. It must not go on forever. */
export const rounds = alive("rounds", () => new Map<string, number>());
const maxRounds = 3;
export const mayHandOver = (taskId: string) =>
  (rounds.get(taskId) ?? 0) < maxRounds;

export type MainJob = {
  work: Awaited<ReturnType<typeof loadWork>>;
  userId: string;
  model?: ChatModel;
  history: MokuMessage[];
  signal: AbortSignal;
  /** The user's message, or nothing for a report. */
  questionId?: string;
  /** What a report answers. */
  prompt?: ModelMessage;
  /** Gets the outcomes once everything handed over has ended. */
  after: (outcomes: Outcome[]) => void;
  onEnd?: (ended: Ended) => void;
};

/** The main agent's turn. It ends as soon as work is handed over. */
export function mainStream(job: MainJob) {
  const { work, userId, model, history, signal, questionId, prompt } = job;
  const { task, project, main, subagents } = work;
  const taskId = task.id;
  let runs: Promise<Outcome>[] = [];

  return replyStream({
    conversation: { id: taskId, taskId },
    questionId,
    agent: tagOf(main),
    signal,
    async work(scribe) {
      scribe.onWorking({ agent: tagOf(main) });
      const language = await modelFor(main, model);
      const [context, place] = await Promise.all([
        contextFor(taskId, history, language, signal),
        work.place(),
      ]);
      const helpers = helpersOf(main, subagents, place);
      const mayAct = mayHandOver(taskId);
      const rules = mayAct && helpers.length ? mainRules(helpers, main.id) : "";
      const messages = prompt ? [...context, prompt] : context;
      const turn = { place, model, signal };
      const reply = act(turn, main, messages, rules, false);
      const { actions, isBroken, hasWords, say } = await answer(
        scribe,
        main,
        reply,
      );
      if (signal.aborted) return;
      const crew = [main, ...subagents];
      const { orders, stopped, isLost } = mayAct
        ? await ordersFrom(taskId, actions, crew, helpers)
        : { orders: [], stopped: 0, isLost: false };
      // What it says comes before the cards.
      const gap = hasWords ? "\n\n" : "";
      if (isBroken || isLost) {
        say(`${gap}I couldn't hand that over. Please ask me again.`);
      } else if (!hasWords && orders.length) {
        const names = orders.map(({ agent }) => agent.name);
        say(`${namesOf(names)} on it.`);
      } else if (!hasWords && stopped) say("Stopped.");
      // It was told not to, and tried all the same.
      if (!mayAct && actions.handoffs.length + actions.followUps.length) {
        say(`${gap}I've stopped handing work over until you write again.`);
      }
      if (!orders.length) return;
      rounds.set(taskId, (rounds.get(taskId) ?? 0) + 1);
      const from = tagOf(main);
      const { onThread } = scribe;
      const start = { taskId, userId, model, place, from, onThread };
      runs = await startThreads(start, orders);
    },
    async onEnd(ended) {
      const { reply, hasWork, isStopped, failure } = ended;
      job.onEnd?.(ended);
      // Work that goes on is not news yet: the report will be.
      const isNews = !isStopped && (failure || (hasWork && !runs.length));
      if (isNews) {
        const agent = tagOf(main);
        await tellSender(userId, { task, project, agent, reply, failure });
      }
      if (runs.length) void Promise.all(runs).then(job.after);
    },
  });
}

function namesOf(all: string[]) {
  const names = [...new Set(all)];
  const last = names.pop();
  return names.length ? `${names.join(", ")} and ${last} are` : `${last} is`;
}
