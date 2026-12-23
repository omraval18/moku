import "server-only";
import type { MokuMessage, Step } from "../contract";
import { act } from "./act";
import { contextFor } from "./context";
import { loadWork } from "./crew";
import { backgroundPrompt, threadRules } from "./crew-prompt";
import { listMessages } from "./history";
import { modelFor } from "./say";
import type { Scribe } from "./scribe";
import { tagOf } from "./tag";
import { aborted, type ThreadJob } from "./thread-run";
import { setThread, thoughts } from "./threads";

type Work = {
  job: ThreadJob;
  history: MokuMessage[];
  /** Resolves when the writers before it are done. */
  lane?: Promise<unknown>;
  scribe: Scribe;
  signal: AbortSignal;
};

/** Waits for its turn, then lets the agent work. */
export async function workOn({ job, history, lane, scribe, signal }: Work) {
  const { thread, model } = job;
  const agent = tagOf(job.agent);
  if (lane || job.after) {
    scribe.onWorking({ agent, thought: "Waiting for its turn" });
    await Promise.race([Promise.all([lane, job.after]), aborted(signal)]);
  }
  if (signal.aborted) return;
  const startedAt = new Date().toISOString();
  await setThread(thread, { state: "working", startedAt });
  scribe.onWorking({ agent });
  const work = await loadWork(thread.taskId, model);
  const [place, language, main] = await Promise.all([
    work.place(),
    modelFor(job.agent, model),
    listMessages(thread.taskId),
  ]);
  const messages = [
    ...backgroundPrompt(main),
    ...(await contextFor(thread.id, history, language, signal)),
  ];
  const turn = { place, model, signal };
  const said = act(turn, job.agent, messages, threadRules, job.writes);
  for await (const part of said) {
    if (part.type === "text") scribe.onText(part.delta);
    else if (part.type === "thought") {
      thoughts.set(thread.id, part.heading);
      scribe.onWorking({ agent, thought: part.heading });
    } else {
      if (part.step.state === "running") {
        thoughts.set(thread.id, doing(part.step));
      }
      scribe.onStep(part.id, part.step);
    }
  }
}

const verbs: Record<Step["kind"], string> = {
  setup: "Installing",
  read: "Reading",
  search: "Searching",
  edit: "Editing",
  run: "Running",
  other: "Using",
};

const doing = ({ kind, title, note }: Step) =>
  (note ?? `${verbs[kind]} ${title}`).slice(0, 120);
