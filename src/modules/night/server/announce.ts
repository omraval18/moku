import "server-only";
import type { Night, NightJob } from "@/modules/night/contract";
import type { NotificationKind } from "@/modules/notifications/contract";
import { notify } from "@/modules/notifications/server";
import { listProjects } from "@/modules/projects/server";
import { type Log, redact } from "./runner/log";
import type { Store } from "./runner/store";

const kinds: Record<string, NotificationKind> = {
  ready: "job_ready",
  needs_you: "job_needs_you",
  ended: "night_ended",
  stopped: "night_stopped",
};
const titles: Partial<Record<NotificationKind, string>> = {
  job_ready: "Pull request ready",
  job_needs_you: "A fix needs you",
  night_ended: "The night is over",
  night_stopped: "The night stopped early",
};

/** The same log, which also tells everyone in the app when a job or the night ends. */
export function announcing(log: Log, store: Store, night: Night): Log {
  const project = async () =>
    (await listProjects()).find(
      ({ repo }) => repo.toLowerCase() === night.repo.toLowerCase(),
    );
  const github = `https://github.com/${night.repo}`;

  async function announce(
    kind: NotificationKind,
    id: string | null,
    why: string,
  ) {
    const queue = await store.readQueue();
    const { id: projectId, name = night.repo } = (await project()) ?? {};
    const isJob = kind === "job_ready" || kind === "job_needs_you";
    const job = isJob ? queue.find((item) => item.id === id) : undefined;
    const file = job?.file.split("/").at(-1);

    /** With no pull request to look at, the crew can say what to do. */
    const ask = `${file ? `The night job for ${job?.file}` : "The night"} stopped: ${why.slice(0, 400)}\n\nWhat should I do?`;
    const chat = projectId
      ? `/?${new URLSearchParams({ project: projectId, draft: ask })}`
      : `${github}/pulls`;
    const bodies: Partial<Record<NotificationKind, string>> = {
      job_ready: `#${job?.pr} fixes ${count(job?.issues.length ?? 0, "issue")} in ${file}`,
      job_needs_you: `${file}: ${why}`,
      night_ended: summary(queue),
    };
    const isDone = kind === "job_ready" || kind === "night_ended";

    await notify("everyone", {
      key: job
        ? `job:${night.repo}:${job.id}`.slice(0, 300)
        : `night:${night.startedAt}`,
      kind,
      title: titles[kind] ?? "",
      body: bodies[kind] ?? why,
      place: name,
      href: job?.pr
        ? `${github}/pull/${job.pr}`
        : isDone
          ? `${github}/pulls`
          : chat,
      agent: null,
    });
  }

  return {
    ...log,
    async write(job, agent, step, message) {
      await log.write(job, agent, step, message);
      const kind = agent === "engine" ? kinds[step] : undefined;
      if (!kind) return;
      // The night goes on, whether or not anyone hears of it.
      await announce(kind, job, redact(message)).catch(console.error);
    },
  };
}

function summary(queue: NightJob[]) {
  const total = (state: NightJob["state"]) =>
    queue.filter((job) => job.state === state).length;
  const waiting = total("needs_you");
  const ready = `${count(total("ready"), "pull request")} ready to review`;
  return waiting
    ? `${ready}, ${count(waiting, "fix", "fixes")} waiting for you`
    : ready;
}

const count = (n: number, one: string, many = `${one}s`) =>
  `${n} ${n === 1 ? one : many}`;
