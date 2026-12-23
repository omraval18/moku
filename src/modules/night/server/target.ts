import "server-only";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import type { Sonar } from "../ports";
import type { NightConfig } from "./config";
import type { FindJobs } from "./runner/night";
import { newJobs } from "./sonar";
import { git, run } from "./worktrees";

/** Clones the target repo once and returns where it is. */
export async function cloneTarget({ MOKU_REPO, MOKU_WORK_DIR }: NightConfig) {
  const dir = path.join(MOKU_WORK_DIR, "repos", MOKU_REPO.replace("/", "--"));
  if (!existsSync(path.join(dir, ".git"))) {
    await mkdir(path.dirname(dir), { recursive: true });
    const url = `https://github.com/${MOKU_REPO}.git`;
    await git(path.dirname(dir), "clone", "-q", url, dir);
  }
  return dir;
}

async function labelledIssues(repo: string): Promise<string[]> {
  const { code, stdout, tail } = await run("gh", [
    ...["issue", "list", "--repo", repo, "--label", "moku"],
    ...["--limit", "100", "--json", "title,body"],
  ]);
  if (code !== 0) throw new Error(`gh issue list failed: ${tail}`);
  const issues: { title: string; body: string }[] = JSON.parse(stdout);
  return issues.map(({ title, body }) => `${title}\n${body}`);
}

export const createFindJobs =
  (repo: string, repoDir: string, sonar: Sonar): FindJobs =>
  async (existing) => {
    await git(repoDir, "fetch", "-q", "--prune", "origin");
    const tree = ["ls-tree", "-r", "--name-only", "origin/main"];
    const files = (await git(repoDir, ...tree)).split("\n").filter(Boolean);
    const labelled = await labelledIssues(repo);
    return newJobs(await sonar.openIssues(), { files, existing, labelled });
  };
