import "server-only";
import path from "node:path";
import type { Gate } from "@/modules/sonar/contract";
import {
  ensureProject,
  runScan,
  type StoredSonar,
  withFolder,
} from "@/modules/sonar/server";
import type { Sonar } from "../../ports";
import { git } from "../worktrees";
import { createSonar } from "./client";

type Pull = { pr: number; sha: string; branch: string };

const base = "main";

/** Moku scans the code itself, so SonarQube needs no access to the repo. */
export async function scannedSonar(
  connection: StoredSonar,
  repo: string,
  repoDir: string,
): Promise<Sonar> {
  const project = await ensureProject(connection, repo, base);
  const reader = createSonar({
    projectKey: project,
    organization: connection.organization.key,
    token: connection.token,
  });
  let scanned = "";

  /** A clone of its own: the scanner needs git, but must not touch the work. */
  const scan = (sha: string, pull?: Pull): Promise<Gate> =>
    withFolder(async (folder) => {
      const code = path.join(folder, "code");
      await git(folder, "init", "-q", "-b", "scan", code);
      const main = `refs/remotes/origin/${base}`;
      await git(code, "fetch", "-q", repoDir, `${main}:${main}`);
      if (pull) {
        await git(code, "fetch", "-q", repoDir, `refs/heads/${pull.branch}`);
      }
      const links = ["-c", "core.symlinks=false"];
      const branch = pull?.branch ?? base;
      await git(code, ...links, "checkout", "-q", "-B", branch, sha);
      return runScan({
        connection,
        project,
        folder: code,
        pullRequest: pull && { number: pull.pr, branch, base },
      });
    });

  return {
    ...reader,
    async openIssues() {
      const sha = (await git(repoDir, "rev-parse", `origin/${base}`)).trim();
      if (sha !== scanned) await scan(sha);
      scanned = sha;
      return reader.openIssues();
    },
    gate: (pull) => scan(pull.sha, pull),
  };
}
