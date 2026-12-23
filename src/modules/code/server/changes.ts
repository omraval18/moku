import "server-only";
import { openPull } from "@/modules/github/server";
import type { Project } from "@/modules/projects/contract";
import type { Task } from "@/modules/tasks/contract";
import { AppError } from "@/shared/server";
import type { Changes, FileChange } from "../contract";
import { gitFor } from "./git";
import { pushedCommit, pushedRef, remoteBranch } from "./pushed";
import { commitWork, gitIn, workspaceFile } from "./workspace";

const maxPatch = 20_000;

/** What the agents changed in a conversation, against where they started. */
export async function changesOf(taskId: string): Promise<Changes> {
  const known = await workspaceFile(taskId).read();
  if (!known) {
    return {
      files: [],
      branch: null,
      pull: null,
      isPushed: false,
      isReview: false,
    };
  }
  const { run } = gitIn(taskId, known);
  const plain = ["--no-color", "--no-ext-diff", "--no-textconv"];
  const [patch, head, pushed] = await Promise.all([
    run("diff", ...plain, "--no-renames", known.base, "HEAD"),
    run("rev-parse", "HEAD"),
    pushedCommit(taskId, known),
  ]);
  return {
    files: patch ? patch.split(/^(?=diff --git )/m).map(toFile) : [],
    branch: known.branch,
    pull: known.pull ?? null,
    isPushed: head === pushed,
    isReview: Boolean(known.reviewed),
  };
}

function toFile(patch: string): FileChange {
  const lines = patch.split("\n");
  const at = lines.findIndex((line) => line.startsWith("@@"));
  const body = at < 0 ? [] : lines.slice(at);
  const nameIn = (mark: string) =>
    lines.find((line) => line.startsWith(mark))?.slice(mark.length);
  const name =
    nameIn("+++ b/") ??
    nameIn("--- a/") ??
    lines[0].replace(/^diff --git a\/(.*) b\/.*$/, "$1");
  return {
    path: name.replace(/\t$/, ""),
    added: body.filter((line) => line.startsWith("+")).length,
    removed: body.filter((line) => line.startsWith("-")).length,
    patch: body.join("\n").trimEnd().slice(0, maxPatch),
  };
}

/** Pushes the branch and opens its pull request, or updates the open one. */
export async function publishChanges(project: Project, task: Task) {
  await commitWork(task.id);
  const known = await workspaceFile(task.id).read();
  const { files } = await changesOf(task.id);
  if (!known || !files.length) {
    throw new AppError("conflict", "There are no changes to publish.");
  }
  if (known.reviewed?.isFork) {
    throw new AppError(
      "conflict",
      "This pull request comes from a fork, where Moku can't push.",
    );
  }
  const branch = remoteBranch(known);
  // Asks for the token first, so a missing connection says so by name.
  const pull = await openPull(
    project.repo,
    {
      head: branch,
      base: known.baseBranch,
      title: task.title,
      body: `Made in a Moku conversation.\n\n${files.map(({ path }) => `- \`${path}\``).join("\n")}\n\nA person reviews and merges. Moku never merges.`,
    },
    async () => {
      const { url, run } = await gitFor(project.repo);
      const { where } = gitIn(task.id, known);
      const target = `HEAD:refs/heads/${branch}`;
      await run(...where, "push", "-q", url, target).catch(() => {
        throw new AppError("internal", "GitHub did not take the branch.");
      });
      await run(...where, "update-ref", pushedRef(known.branch), "HEAD");
    },
  );
  await workspaceFile(task.id).update(() => ({ ...known, pull }));
  return changesOf(task.id);
}
