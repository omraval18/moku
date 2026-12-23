import "server-only";
import { existsSync } from "node:fs";
import { rm } from "node:fs/promises";
import { join, resolve } from "node:path";
import { hideFromGit } from "@/modules/code/server";
import type { NightJob } from "../../contract";
import type { Worktrees } from "../../ports";
import { git, tryGit } from "./git";
import { gitPath, restore, unlock } from "./recover";

export { type RunOptions, run } from "./exec";
export { git, tryGit } from "./git";
export { restore, shield, unlock } from "./recover";

export type WorktreeOptions = {
  /** A local clone of the target repo, with `origin` on GitHub. */
  repoDir: string;
  /** Where the worktrees go, one folder per job. */
  root: string;
  base?: string;
};

/** Refuses ids and branches that could leave the folder or hit the base. */
export function assertSafe(job: NightJob, base: string) {
  if (!/^\w[\w.-]*$/.test(job.id)) throw new Error("Unsafe job id");
  const { branch } = job;
  if (!/^\w[\w./-]*$/.test(branch) || [base, "main", "master"].includes(branch))
    throw new Error(`Unsafe branch: ${branch}`);
}

export function createWorktrees(options: WorktreeOptions): Worktrees {
  const { base = "main" } = options;
  const repoDir = resolve(options.repoDir);
  const path = (job: NightJob) => join(resolve(options.root), job.id);

  const hasRef = async (ref: string) =>
    (await tryGit(repoDir, "rev-parse", "-q", "--verify", ref)).code === 0;

  /** False too for one that a kill left half made. */
  async function usable(dir: string) {
    if (!existsSync(join(dir, ".git"))) return false;
    const head = await tryGit(dir, "rev-parse", "-q", "--verify", "HEAD");
    return head.code === 0 && !existsSync(await gitPath(dir, "locked"));
  }

  async function add(dir: string, branch: string) {
    await tryGit(repoDir, "worktree", "remove", "--force", "--force", dir);
    await rm(dir, { recursive: true, force: true });
    await git(repoDir, "worktree", "prune");
    await rm(await gitPath(repoDir, `refs/heads/${branch}.lock`), {
      force: true,
    });
    if (await hasRef(`refs/heads/${branch}`)) {
      await git(repoDir, "worktree", "add", "-f", dir, branch);
      return;
    }
    const remote = `refs/remotes/origin/${branch}`;
    const start = (await hasRef(remote)) ? remote : `origin/${base}`;
    await git(
      repoDir,
      "worktree",
      "add",
      "--no-track",
      "-b",
      branch,
      dir,
      start,
    );
  }

  return {
    path,
    async prepare(job) {
      assertSafe(job, base);
      const dir = path(job);
      await git(repoDir, "fetch", "-q", "--prune", "origin");
      if (!(await usable(dir))) await add(dir, job.branch);
      await hideFromGit(await gitPath(dir, "info/exclude"));
      await unlock(dir, job.branch);
      await restore(dir);
      await git(dir, "reset", "-q", "--hard");
      await git(dir, "clean", "-fdq");
      await git(dir, "checkout", "-q", "-f", job.branch);
      // Take commits that are only on GitHub. Fails harmlessly if there are none.
      await tryGit(dir, "merge", "-q", "--ff-only", `origin/${job.branch}`);
      return dir;
    },
    /** Everything the branch changes, committed or not. */
    async diff(job) {
      const dir = path(job);
      await unlock(dir, job.branch);
      await restore(dir);
      await git(dir, "add", "-A", "--intent-to-add");
      const from = await git(dir, "merge-base", `origin/${base}`, "HEAD");
      return git(
        dir,
        "diff",
        "--no-renames",
        "--no-ext-diff",
        "--no-textconv",
        "--no-color",
        "--text",
        "--src-prefix=a/",
        "--dst-prefix=b/",
        from.trim(),
      );
    },
  };
}
