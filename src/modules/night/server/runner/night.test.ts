import { spawnSync } from "node:child_process";
import { mkdtemp, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { afterEach, beforeEach, expect, test } from "vitest";
import { stepNames } from "@/modules/night/contract";
import type { Step, Steps } from "@/modules/night/ports";
import { createLog } from "./log";
import { runNight } from "./night";
import { standInJob } from "./stand-ins";
import { createStore } from "./store";

let root: string;
beforeEach(async () => {
  root = await mkdtemp(path.join(tmpdir(), "moku-night-"));
});
afterEach(() => rm(root, { recursive: true, force: true }));

const fixture = fileURLToPath(new URL("crash.fixture.ts", import.meta.url));
const engine = (killIn: string) =>
  spawnSync(
    process.execPath,
    ["--conditions=react-server", "--import", "tsx", fixture],
    {
      env: { ...process.env, MOKU_STATE_DIR: root, KILL_IN: killIn },
      encoding: "utf8",
    },
  );

test("kill -9 in each step resumes there and repeats no finished step", async () => {
  for (const step of stepNames) expect(engine(step).signal).toBe("SIGKILL");
  expect(engine("").status).toBe(0);

  // Each step ran twice: the killed run and the one after it.
  const calls = await readFile(path.join(root, "calls"), "utf8");
  expect(calls.trim().split("\n")).toEqual(stepNames.flatMap((s) => [s, s]));
  expect((await createStore(root).readJob("job")).state).toBe("ready");
}, 60_000);

test("a change the judge rejects never reaches a pull request", async () => {
  const called: string[] = [];
  const steps = Object.fromEntries(
    stepNames.map((name): [string, Step] => [
      name,
      async () => {
        called.push(name);
        return name === "judge"
          ? { kind: "retry", reason: "tests failed" }
          : { kind: "done", changes: name === "brief" ? { brief: "b" } : {} };
      },
    ]),
  ) as Steps;
  const store = createStore(root);
  let time = 0;
  await runNight({
    store,
    log: createLog(root),
    steps,
    findJobs: async () => [standInJob("job")],
    endsAt: new Date(1),
    now: () => time,
    sleep: async () => {
      time = 1;
    },
  });

  expect(called).toEqual([
    "brief",
    "fix",
    "judge",
    "fix",
    "judge",
    "fix",
    "judge",
  ]);
  expect(await store.readJob("job")).toMatchObject({
    state: "needs_you",
    try: 3,
    lastError: "judge: tests failed",
  });
});
