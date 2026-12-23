import "server-only";
import type { PullDetails } from "@/modules/github/server";
import type { Project } from "@/modules/projects/contract";
import type { Task } from "@/modules/tasks/contract";
import { AppError } from "@/shared/server";
import { codeFor } from "./code";
import { git, gitFor } from "./git";
import { pushedRef } from "./pushed";
import { storeOf } from "./snapshot";
import { openWorkspace, workspaceFile } from "./workspace";

const maxHistory = 200;

/** Gives a conversation the code of a pull request instead of a new branch. */
export async function openPullWorkspace(
  project: Project,
  task: Task,
  number: number,
  pull: PullDetails,
) {
  if (!(await codeFor(project))) {
    throw new AppError("conflict", "Moku has no code of this project yet.");
  }
  const store = `--git-dir=${storeOf(project.id)}`;
  const { run, url } = await gitFor(project.repo);
  const fetch = (depth: number, commit: string) =>
    run(store, "fetch", "-q", `--depth=${depth}`, "--no-tags", url, commit);
  // As far back as its base, so that both ends are connected.
  await fetch(Math.min(pull.commits + 1, maxHistory), pull.commit);
  await git(store, "cat-file", "-e", pull.base).catch(() =>
    fetch(1, pull.base),
  );
  const branch = `moku/review-${number}-${task.id.slice(-6).toLowerCase()}`;
  await git(store, "branch", "-f", branch, pull.commit);
  await git(store, "update-ref", pushedRef(branch), pull.commit);
  await workspaceFile(task.id).update(() => ({
    projectId: project.id,
    branch,
    base: pull.base,
    baseBranch: pull.baseBranch,
    pull: { number, url: pull.url },
    reviewed: { branch: pull.branch, isFork: pull.isFork },
  }));
  await openWorkspace(project, task);
}
