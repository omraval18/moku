import "server-only";
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { setTimeout as sleep } from "node:timers/promises";
import { z } from "zod";
import { workRoot } from "@/modules/code/server";
import type { Gate } from "../contract";
import type { StoredSonar } from "./connection";
import { createRequest, SonarError, sonarUrl } from "./request";

export type ScanOrder = {
  connection: StoredSonar;
  /** The SonarQube key. */
  project: string;
  /** A copy of the code that only this scan uses. */
  folder: string;
  /** Left out for a scan of the main branch. Needs git in the folder. */
  pullRequest?: { number: number; branch: string; base: string };
};

const maxMs = 20 * 60_000;
const pollMs = 3_000;

const taskPage = z.object({
  task: z.object({
    status: z.string(),
    analysisId: z.string().optional(),
    errorMessage: z.string().optional(),
  }),
});
const gatePage = z.object({
  projectStatus: z.object({ status: z.string() }),
});

/** Gives the job a folder of its own, outside Moku's checkout. */
export async function withFolder<T>(job: (folder: string) => Promise<T>) {
  const root = path.join(workRoot(), "scans");
  await mkdir(root, { recursive: true, mode: 0o700 });
  const folder = await mkdtemp(path.join(root, "scan-"));
  try {
    return await job(folder);
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** Scans the folder, waits for SonarQube and returns its quality gate. */
export const runScan = (order: ScanOrder): Promise<Gate> =>
  withFolder(async (out) => {
    // These settings could start a program or send the token elsewhere.
    await rm(path.join(order.folder, "sonar-project.properties"), {
      force: true,
    });
    const report = path.join(out, "report.txt");
    await runScanner(order, out, report);
    const id = (await readFile(report, "utf8")).match(/^ceTaskId=(.+)$/m)?.[1];
    if (!id) throw new Error("SonarQube took no report");

    const request = createRequest({ token: order.connection.token });
    const analysisId = await finished(id.trim(), request);
    const { projectStatus } = gatePage.parse(
      await request("/api/qualitygates/project_status", { analysisId }),
    );
    if (projectStatus.status === "OK") return "passed";
    return projectStatus.status === "ERROR" ? "failed" : "pending";
  });

function runScanner(order: ScanOrder, out: string, report: string) {
  const { connection, project, folder, pullRequest } = order;
  const settings = {
    "sonar.host.url": sonarUrl,
    "sonar.organization": connection.organization.key,
    "sonar.projectKey": project,
    "sonar.projectBaseDir": folder,
    "sonar.sources": ".",
    // Moku sends no coverage. The gate would read that as none at all.
    "sonar.coverage.exclusions": "**/*",
    "sonar.working.directory": path.join(out, "work"),
    "sonar.scanner.metadataFilePath": report,
    ...(pullRequest
      ? {
          "sonar.pullrequest.key": pullRequest.number,
          "sonar.pullrequest.branch": pullRequest.branch,
          "sonar.pullrequest.base": pullRequest.base,
        }
      : { "sonar.scm.disabled": true }),
  };
  const program = path.resolve(
    /* turbopackIgnore: true */ "node_modules/@sonar/scan/bin/sonar-scanner.js",
  );
  const args = Object.entries(settings).map(
    ([name, value]) => `-D${name}=${value}`,
  );
  const env = {
    NODE_ENV: process.env.NODE_ENV,
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    SONAR_TOKEN: connection.token,
    // The scanner downloads itself and its own Java here, once.
    SONAR_USER_HOME: path.join(workRoot(), "sonar"),
  };
  return new Promise<void>((resolve, reject) => {
    execFile(
      process.execPath,
      [program, ...args],
      { cwd: out, env, timeout: maxMs, maxBuffer: 64 * 1024 * 1024 },
      (error, stdout, stderr) => {
        if (!error) return resolve();
        const why = reasonIn(`${stdout}\n${stderr}`);
        reject(new Error(why.replaceAll(connection.token, "***")));
      },
    );
  });
}

/** The scanner's first error says why, the later ones only that it stopped. */
function reasonIn(output: string) {
  const errors = output.match(/^.*\bERROR\b.*$/gm) ?? [];
  const line = errors[0]?.replace(/^.*?\bERROR\b[\]:\s]*/, "").trim();
  return (line || "The scan stopped without a reason").slice(0, 300);
}

async function finished(id: string, request: ReturnType<typeof createRequest>) {
  for (const end = Date.now() + maxMs; Date.now() < end; await sleep(pollMs)) {
    const answer = await request("/api/ce/task", { id }).catch((error) => {
      if (error instanceof SonarError && error.temporary) return null;
      throw error;
    });
    if (!answer) continue;
    const { status, analysisId, errorMessage } = taskPage.parse(answer).task;
    if (status === "SUCCESS" && analysisId) return analysisId;
    if (status === "FAILED" || status === "CANCELED") {
      throw new Error(errorMessage ?? "SonarQube could not read the report");
    }
  }
  throw new Error("SonarQube took too long");
}
