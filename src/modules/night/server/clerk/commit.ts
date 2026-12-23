import type { NightJob } from "../../contract";
import { isAllowed } from "../judge";
import { git, tryGit } from "../worktrees";

export type Author = { name: string; email: string };

async function changedFiles(worktree: string) {
  const status = await git(
    worktree,
    ...["status", "--porcelain", "-z", "--no-renames", "-uall"],
  );
  return status
    .split("\0")
    .filter(Boolean)
    .map((entry) => entry.slice(3));
}

/** Commits the target and its test, nothing else. No diff, no commit. */
export async function commit(worktree: string, job: NightJob, author?: Author) {
  await git(worktree, "reset", "-q");
  const files = (await changedFiles(worktree)).filter((file) =>
    isAllowed(file, job.file),
  );
  if (files.length > 0) {
    await git(worktree, "--literal-pathspecs", "add", "-A", "--", ...files);
  }
  const staged = await tryGit(worktree, "diff", "--cached", "--quiet");
  if (staged.code === 0) return;
  const identity = author
    ? ["-c", `user.name=${author.name}`, "-c", `user.email=${author.email}`]
    : [];
  await git(
    worktree,
    ...identity,
    ...["commit", "-q", "-m", `fix: SonarQube issues in ${job.file}`],
  );
}
