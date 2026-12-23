import "server-only";
import { AppError, jsonFile } from "@/shared/server";
import type { Scan } from "../contract";
import { type StoredSonar, storedSonar } from "./connection";
import { searchIssues } from "./issues";
import { issuesUrl } from "./project";
import { createRequest, SonarError } from "./request";
import { runScan, type ScanOrder } from "./scan";

/** How the last scan ended, and which commit it looked at. */
type Last = { of: string; result: Scan };

/** `id` is a project's, or a task's for its pull request. */
const last = (id: string) => jsonFile<Last | null>(["scans", id], null);

// Dev reloads re-evaluate this module and must not scan twice.
const shared = globalThis as {
  mokuScans?: { running: Set<string>; queue: Promise<void> };
};
shared.mokuScans ??= { running: new Set(), queue: Promise.resolve() };
const scans = shared.mokuScans;

type Job = {
  id: string;
  /** For the log. */
  name: string;
  commit: string;
  scan: (connection: StoredSonar) => Promise<{ commit: string; result: Scan }>;
};

/** Answers at once, and scans a commit that SonarQube has not seen. */
export async function lastScan(
  find: () => Promise<Job | null> | Job | null,
): Promise<Scan> {
  let connection: StoredSonar | null;
  try {
    connection = await storedSonar();
  } catch (error) {
    if (!(error instanceof AppError)) throw error;
    return { state: "failed", reason: error.message };
  }
  if (!connection) return { state: "off" };
  const job = await find();
  if (!job) return { state: "waiting" };
  if (scans.running.has(job.id)) return { state: "scanning" };
  const known = await last(job.id).read();
  if (known?.of === markOf(connection, job.commit)) return known.result;
  start(job, connection);
  return { state: "scanning" };
}

/** For a try again, and when what was scanned is gone. */
export async function forgetScan(id: string) {
  if (!scans.running.has(id)) await last(id).remove();
}

const markOf = ({ organization }: StoredSonar, commit: string) =>
  `${organization.key}@${commit}`;

/** One at a time: a scan takes a lot of memory. */
function start(job: Job, connection: StoredSonar) {
  if (scans.running.has(job.id)) return;
  scans.running.add(job.id);
  scans.queue = scans.queue
    .then(() => run(job, connection))
    .catch((error) => console.error(`No scan of ${job.name}:`, error))
    .finally(() => scans.running.delete(job.id));
}

async function run(job: Job, connection: StoredSonar) {
  const { commit, result } = await job
    .scan(connection)
    .catch((error: Error): { commit: string; result: Scan } => {
      console.error(`Scan of ${job.name} failed: ${error.message}`);
      const { message } =
        error instanceof SonarError ? error.toAppError() : error;
      return {
        commit: job.commit,
        result: { state: "failed", reason: message },
      };
    });
  const of = markOf(connection, commit);
  await last(job.id).update(() => ({ of, result }));
}

/** Scans a folder and reads what SonarQube found in it. */
export async function scanFolder(order: ScanOrder): Promise<Scan> {
  const { connection, project, pullRequest } = order;
  const gate = await runScan(order);
  const found = await searchIssues(createRequest(connection), project, {
    ...{ ps: "100", s: "SEVERITY", asc: "false" },
    ...(pullRequest && { pullRequest: String(pullRequest.number) }),
  });
  const url = issuesUrl(project, pullRequest?.number);
  return { state: "ready", ...found, gate, url };
}
