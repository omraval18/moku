import "server-only";
import { setTimeout as sleep } from "node:timers/promises";
import type { Project } from "@/modules/projects/contract";
import type { Scan } from "@/modules/sonar/contract";
import { scanPull, scanState } from "@/modules/sonar/server";

const maxIssues = 30;
/** A reply does not wait for SonarQube. */
const maxWaitMs = 3_000;

/** What SonarQube found, as every agent reads it. */
export async function scanFacts(project: Project, taskId: string) {
  const scans = await Promise.race([
    Promise.all([scanState(project), scanPull(project, taskId)]),
    sleep(maxWaitMs, null),
  ]).catch(() => null);
  if (!scans) return { state: "SonarQube does not answer" };
  const [main, pull] = scans;
  return {
    defaultBranch: shortOf(main),
    pullRequest: pull.state === "waiting" ? undefined : shortOf(pull),
  };
}

function shortOf(scan: Scan) {
  if (scan.state === "off") return { state: "not connected" };
  if (scan.state !== "ready") return scan;
  const { total, issues, gate } = scan;
  return {
    qualityGate: gate,
    openIssues: total,
    worst: issues
      .slice(0, maxIssues)
      .map(
        ({ file, line, severity, message, rule }) =>
          `${file}${line ? `:${line}` : ""} ${severity} ${message.slice(0, 200)} (${rule})`,
      ),
  };
}
