import "server-only";
import { cp } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import { codeFor, codeState } from "@/modules/code/server";
import type { Project } from "@/modules/projects/contract";
import { AppError, jsonFile } from "@/shared/server";
import type { ProjectScan } from "../contract";
import { type StoredSonar, storedSonar } from "./connection";
import { ensureProject, issuesUrl } from "./project";
import { createRequest, SonarError } from "./request";
import { runScan, withFolder } from "./scan";

/** How the last scan ended, and what it looked at. */
type Last = { of: string; result: ProjectScan };

const last = (projectId: string) =>
  jsonFile<Last | null>(["scans", projectId], null);

// Dev reloads re-evaluate this module and must not scan twice.
const shared = globalThis as {
  mokuScans?: { running: Set<string>; queue: Promise<void> };
};
shared.mokuScans ??= { running: new Set(), queue: Promise.resolve() };
const scans = shared.mokuScans;

const countPage = z.object({ paging: z.object({ total: z.number() }) });

/** Answers at once, and scans a commit that SonarQube has not seen. */
export async function scanState(project: Project): Promise<ProjectScan> {
  let connection: StoredSonar | null;
  try {
    connection = await storedSonar();
  } catch (error) {
    if (!(error instanceof AppError)) throw error;
    return { state: "failed", reason: error.message };
  }
  if (!connection) return { state: "off" };
  if (scans.running.has(project.id)) return { state: "scanning" };
  const code = codeState(project);
  if (code.state !== "ready") return { state: "waiting" };

  const known = await last(project.id).read();
  const of = `${connection.organization.key}@${code.commit}`;
  if (known?.of === of) return known.result;
  startScan(project, connection);
  return { state: "scanning" };
}

/** Forgets the last result, for a try again. */
export async function scanAgain(project: Project): Promise<ProjectScan> {
  if (!scans.running.has(project.id)) await last(project.id).remove();
  return scanState(project);
}

/** One at a time: a scan takes a lot of memory. */
function startScan(project: Project, connection: StoredSonar) {
  if (scans.running.has(project.id)) return;
  scans.running.add(project.id);
  scans.queue = scans.queue
    .then(() => scan(project, connection))
    .catch((error) => console.error(`No scan of ${project.repo}:`, error))
    .finally(() => scans.running.delete(project.id));
}

async function scan(project: Project, connection: StoredSonar) {
  const code = await codeFor(project);
  if (!code) return;
  const result = await scanFolder(project, connection, code).catch(
    (error: Error): ProjectScan => {
      console.error(`Scan of ${project.repo} failed: ${error.message}`);
      const { message } =
        error instanceof SonarError ? error.toAppError() : error;
      return { state: "failed", reason: message };
    },
  );
  const of = `${connection.organization.key}@${code.commit}`;
  await last(project.id).update(() => ({ of, result }));
}

const scanFolder = (
  { repo }: Project,
  connection: StoredSonar,
  code: { folder: string; branch: string },
) =>
  withFolder(async (base): Promise<ProjectScan> => {
    const project = await ensureProject(connection, repo, code.branch);
    // Agents read the original, which must stay as it is.
    const folder = path.join(base, "code");
    await cp(code.folder, folder, { recursive: true });
    await runScan({ connection, project, folder });
    const { paging } = countPage.parse(
      await createRequest(connection)("/api/issues/search", {
        componentKeys: project,
        resolved: "false",
        ps: "1",
      }),
    );
    return { state: "ready", issues: paging.total, url: issuesUrl(project) };
  });
