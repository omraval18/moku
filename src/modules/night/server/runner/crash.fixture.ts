// One engine process for the kill test. It dies by SIGKILL inside `KILL_IN`.
import { appendFileSync } from "node:fs";
import path from "node:path";
import { type StepName, stepNames } from "@/modules/night/contract";
import type { Step, Steps } from "@/modules/night/ports";
import { createLog } from "./log";
import { runNight } from "./night";
import { standInJob } from "./stand-ins";
import { createStore } from "./store";

const store = createStore();

const run = (name: StepName) => async () => {
  appendFileSync(path.join(store.root, "calls"), `${name}\n`);
  if (process.env.KILL_IN === name) process.kill(process.pid, "SIGKILL");
  return { kind: "done" as const };
};

await runNight({
  store,
  log: createLog(store.root),
  steps: Object.fromEntries(
    stepNames.map((n): [string, Step] => [n, run(n)]),
  ) as Steps,
  findJobs: async () => [standInJob("job")],
  endsAt: new Date(Date.now() + 60_000),
  // The queue is empty, so the job is over.
  sleep: async () => process.exit(0),
});
