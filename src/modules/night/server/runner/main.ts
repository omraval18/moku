import { setTimeout as sleep } from "node:timers/promises";
import { createLog } from "./log";
import { runNight } from "./night";
import { standInJobs, standInSteps } from "./stand-ins";
import { createStore } from "./store";

const store = createStore();
const log = createLog(store.root);
const repo = process.env.MOKU_REPO || "stand-in/repo";
const hours = Number(process.env.MOKU_HOURS || 6.25);

// A restart before the end time carries on with the same night.
let night = await store.readNight();
if (!night || night.repo !== repo || Date.parse(night.endsAt) <= Date.now()) {
  const startedAt = new Date();
  const endsAt = new Date(startedAt.getTime() + hours * 3_600_000);
  night = {
    repo,
    startedAt: startedAt.toISOString(),
    endsAt: endsAt.toISOString(),
  };
  await store.writeNight(night);
  await log.write(null, "engine", "started", `night on ${repo}`);
}

const result = await runNight({
  store,
  log,
  steps: standInSteps,
  findJobs: standInJobs,
  endsAt: new Date(night.endsAt),
  sleep: (ms) => sleep(ms),
});
process.exitCode = result === "stopped" ? 1 : 0;
