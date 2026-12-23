import "server-only";
import {
  defineWorkflow,
  OmegaRuntime,
  tool,
  toolStep,
} from "@future-agi/omega-core";
import { AgentWorkflowRunner } from "@future-agi/omega-core/workflow";
import {
  type NightJob,
  type StepName,
  stepNames,
} from "@/modules/night/contract";
import {
  ProviderLost,
  type StepOutcome,
  type Steps,
} from "@/modules/night/ports";
import { type Log, redact } from "./log";
import type { Store } from "./store";

const agents: Record<StepName, string> = {
  brief: "scout",
  fix: "fixer",
  judge: "judge",
  review: "reviewer",
  pr: "clerk",
  gate: "gate",
};
const waitMs = 60_000;

export type TryContext = {
  steps: Steps;
  store: Store;
  log: Log;
  isOver: () => boolean;
  sleep: (ms: number) => Promise<void>;
};

/** `halted` means the night ended while a step was waiting. */
export type TryResult =
  | { kind: "done" }
  | { kind: "halted" }
  | { kind: "retry" | "park" | "stop"; reason: string };

/**
 * Runs one try of a job as an Omega workflow, from its checkpoint if it has one.
 * The graph is the same for every try, so a checkpoint always fits it.
 */
export async function runTry(
  job: NightJob,
  context: TryContext,
): Promise<TryResult> {
  const { steps, store, log, isOver, sleep } = context;
  let failure: TryResult | null = null;

  async function runStep(name: StepName) {
    let current = await store.readJob(job.id);
    // A later try goes back to `fix` and keeps the first brief.
    if (name === "brief" && current.try > 1 && current.brief !== null) return;
    current = await store.updateJob(job.id, { step: name });
    await log.write(job.id, agents[name], name, `started, try ${current.try}`);
    let waiting = "";
    for (;;) {
      const outcome = await steps[name](current).catch(
        (error: unknown): StepOutcome => ({
          kind: error instanceof ProviderLost ? "wait" : "retry",
          reason: error instanceof Error ? error.message : String(error),
        }),
      );
      if (outcome.changes) await store.updateJob(job.id, outcome.changes);
      if (outcome.kind === "done") {
        await log.write(job.id, agents[name], name, "done");
        return;
      }
      const reason = redact(`${name}: ${outcome.reason}`);
      if (outcome.kind !== "wait") failure = { kind: outcome.kind, reason };
      else if (isOver()) failure = { kind: "halted" };
      if (failure) throw new Error(reason);
      if (reason !== waiting)
        await log.write(job.id, agents[name], name, `waiting, ${reason}`);
      waiting = reason;
      await sleep(waitMs);
    }
  }

  const definition = defineWorkflow({
    name: "moku-job",
    steps: stepNames.map((name) =>
      toolStep(
        name,
        tool({
          name,
          description: `The ${name} step of a job.`,
          inputSchema: {},
          execute: async () => {
            await runStep(name);
            return { ok: true };
          },
        }),
        { arguments: {} },
      ),
    ),
  });
  const runtime = new OmegaRuntime();
  for (const each of definition.tools) runtime.tools.register(each);
  const runner = new AgentWorkflowRunner({
    runtime,
    // No tool journal: an interrupted step must run again.
    journal: false,
    onCheckpoint: (checkpoint) => store.writeCheckpoint(job, checkpoint),
  });

  const input = { input: { job: job.id, try: job.try } };
  const checkpoint = await store.readCheckpoint(job);
  if (checkpoint)
    await log.write(
      job.id,
      "engine",
      "resume",
      `from checkpoint, at ${checkpoint.nextNodeIds[0] ?? job.step}`,
    );
  const run = checkpoint
    ? await runner.resume(definition.workflow, input, { checkpoint })
    : await runner.run(definition.workflow, input);

  if (run.status === "succeeded") return { kind: "done" };
  return (
    failure ?? {
      kind: "stop",
      reason: `Omega run ${run.status}: ${JSON.stringify(run.output)}`,
    }
  );
}
