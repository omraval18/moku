import "server-only";
import type { ModelMessage } from "ai";
import type { CrewMember } from "@/modules/agents/server";
import type { ChatModel, Step } from "../contract";
import { type Said, say } from "./say";
import type { Workplace } from "./workplace";

type Turn = {
  place: Workplace;
  model?: ChatModel;
  signal: AbortSignal;
};

/** One run has a limit, so a long job takes several. */
const maxRuns = 4;
const goOn =
  "This message is from Moku. Your last run was cut off before you were done. What you changed is saved in the files. Look at how far you got, go on from there until all of the task is done, and then report on the whole of it.";
const gaveUp =
  '\n\nI stopped before I was done. Write "continue" and I go on from here.';

/** Lets an agent work until it is done, not only until a run ends. */
export async function* act(
  turn: Turn,
  agent: CrewMember,
  messages: ModelMessage[],
  rules: string,
  mayWrite: boolean,
): AsyncGenerator<Exclude<Said, { type: "unfinished" }>> {
  for (let run = 1; ; run++) {
    let isDone = true;
    let words = "";
    for await (const said of runOnce(turn, agent, messages, rules, mayWrite)) {
      if (said.type === "unfinished") isDone = false;
      else {
        if (said.type === "text") words += said.delta;
        yield said;
      }
    }
    if (isDone || turn.signal.aborted) return;
    if (run === maxRuns) {
      yield { type: "text", delta: gaveUp };
      return;
    }
    messages = [
      ...messages,
      { role: "assistant", content: words.trim() || "(cut off)" },
      { role: "user", content: goOn },
    ];
  }
}

/** Works with the project's files. What a writer changes is always saved. */
async function* runOnce(
  { place, model, signal }: Turn,
  agent: CrewMember,
  messages: ModelMessage[],
  rules: string,
  mayWrite: boolean,
): AsyncGenerator<Said> {
  const canWrite = mayWrite && (await place.openFor(agent));
  if (canWrite) yield* prepare(place, signal);
  const facts = await place.facts(agent, canWrite);
  const instructions = [agent.persona, facts, rules].filter(Boolean);
  try {
    yield* say({
      agent,
      model,
      desk: { code: place.folder(), canWrite },
      instructions: instructions.join("\n\n"),
      messages,
      signal,
    });
  } finally {
    if (canWrite) await place.save();
  }
}

/** Without the project's packages an agent could not run its checks. */
async function* prepare(
  place: Workplace,
  signal: AbortSignal,
): AsyncGenerator<Said> {
  const packages = place.packages();
  if (!packages) return;
  const id = "packages";
  const step: Step = {
    kind: "setup",
    title: "the project's packages",
    state: "running",
  };
  yield { type: "step", id, step };
  const stopped = new Promise<null>((resolve) => {
    signal.addEventListener("abort", () => resolve(null), { once: true });
  });
  const failure = await Promise.race([packages, stopped]);
  if (signal.aborted) return;
  const end: Partial<Step> = failure
    ? { state: "failed", output: failure }
    : { state: "done" };
  yield { type: "step", id, step: { ...step, ...end } };
}
