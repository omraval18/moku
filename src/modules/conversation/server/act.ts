import "server-only";
import type { ModelMessage } from "ai";
import type { CrewMember } from "@/modules/agents/server";
import type { ChatModel, Report, Step, Working } from "../contract";
import { type Said, say } from "./say";
import type { Workplace } from "./workplace";

/** One question and everything its agents need to work on it. */
export type Turn = {
  main: CrewMember;
  subagents: CrewMember[];
  /** Agents the user named with `@`. */
  mentioned: CrewMember[];
  place: Workplace;
  messages: ModelMessage[];
  model?: ChatModel;
  signal: AbortSignal;
  onText: (delta: string) => void;
  onStep: (id: string, step: Step) => void;
  onWorking: (working: Working) => void;
  onReport: (id: string, report: Report) => void;
};

/** Works with the project's files. What a writer changes is always saved. */
export async function* act(
  { place, model, signal }: Turn,
  agent: CrewMember,
  messages: ModelMessage[],
  rules = "",
  isSummary = false,
): AsyncGenerator<Said> {
  const canWrite = !isSummary && (await place.openFor(agent));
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
