import { existsSync } from "node:fs";
import { rm, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import { git } from "./git";

export async function gitPath(worktree: string, name: string) {
  const path = await git(worktree, "rev-parse", "--git-path", name);
  return resolve(worktree, path.trim());
}

/** A killed git leaves lock files. One job owns the worktree, so drop them. */
export async function unlock(worktree: string, branch: string) {
  for (const name of ["index", "HEAD", `refs/heads/${branch}`]) {
    await rm(await gitPath(worktree, `${name}.lock`), { force: true });
  }
}

const marker = "moku-judging";

/** Stages the change, so whatever the checks write can be thrown away. */
export async function shield(worktree: string) {
  await git(worktree, "add", "-A");
  await writeFile(await gitPath(worktree, marker), "");
}

/** Back to the shielded change. Does nothing when no check was interrupted. */
export async function restore(worktree: string) {
  const path = await gitPath(worktree, marker);
  if (!existsSync(path)) return;
  if ((await git(worktree, "ls-files")).trim()) {
    await git(worktree, "checkout", "-q", "--", ".");
  }
  await git(worktree, "clean", "-fdq");
  await rm(path, { force: true });
}
