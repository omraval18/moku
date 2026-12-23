import "server-only";
import { maxTries, type NightJob } from "@/modules/night/contract";
import { runTry, type TryContext } from "./flow";
import { repeatedFailure } from "./stop-rule";

/** New jobs for the queue, most urgent first. */
export type FindJobs = (queue: NightJob[]) => Promise<NightJob[]>;

export type NightOptions = Omit<TryContext, "isOver"> & {
  findJobs: FindJobs;
  endsAt: Date;
  now?: () => number;
};

const idleMs = 10 * 60_000;

/**
 * Works through the queue until the end time. A job that was running when the
 * process died goes first. `stopped` means the night gave up.
 */
export async function runNight(
  options: NightOptions,
): Promise<"ended" | "stopped"> {
  const { store, log, findJobs, endsAt, sleep, now = Date.now } = options;
  const isOver = () => now() >= endsAt.getTime();

  async function stop(job: string | null, reason: string) {
    await log.write(job, "engine", "stopped", reason);
    return "stopped" as const;
  }

  while (!isOver()) {
    const repeated = repeatedFailure(await log.read());
    if (repeated) return stop(null, `5 jobs in a row failed: ${repeated}`);

    const queue = await store.readQueue();
    let job =
      queue.find((each) => each.state === "running") ??
      queue.find((each) => each.state === "queued");

    if (!job) {
      const found = await findJobs(queue).catch(async (error: Error) => {
        await log.write(null, "engine", "queue", error.message);
        return [];
      });
      const added = await store.addJobs(found);
      if (added.length)
        await log.write(null, "engine", "queue", `added ${added.length} jobs`);
      else await sleep(Math.min(idleMs, endsAt.getTime() - now()));
      continue;
    }

    job = await store.updateJob(job.id, { state: "running" });
    while (job.state === "running" && !isOver()) {
      const result = await runTry(job, { ...options, isOver });
      if (result.kind === "halted") break;
      if (result.kind === "stop") return stop(job.id, result.reason);

      const current: NightJob = await store.readJob(job.id);
      if (result.kind === "done") {
        job = await store.updateJob(job.id, {
          state: "ready",
          step: null,
          lastError: null,
        });
        await log.write(job.id, "engine", "ready", "PR ready");
      } else if (result.kind === "park" || current.try >= maxTries) {
        job = await store.updateJob(job.id, {
          state: "needs_you",
          lastError: result.reason,
        });
        await log.write(job.id, "engine", "needs_you", result.reason);
      } else {
        // One write, so a kill cannot count the try twice.
        job = await store.updateJob(job.id, {
          try: current.try + 1,
          step: "fix",
          lastError: result.reason,
        });
        await log.write(job.id, "engine", "retry", result.reason);
      }
    }
  }
  await log.write(null, "engine", "ended", "end time reached");
  return "ended";
}
