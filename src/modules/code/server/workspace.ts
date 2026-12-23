import "server-only";
import { existsSync } from "node:fs";
import { appendFile, mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { skillsPattern } from "@/modules/agents/server";
import type { Project } from "@/modules/projects/contract";
import type { Task } from "@/modules/tasks/contract";
import { jsonFile } from "@/shared/server";
import { codeFor } from "./code";
import { git } from "./git";
import { installPackages } from "./install";
import { agentSettings, storeOf, workRoot } from "./snapshot";

/** A conversation's own copy of the project, on a branch of its own. */
export type Workspace = {
  projectId: string;
  branch: string;
  /** Where it started: the commit, and the branch a pull request goes to. */
  base: string;
  baseBranch: string;
  pull?: { number: number; url: string };
  /** For the review of someone's pull request: its own branch on GitHub. */
  reviewed?: { branch: string; isFork: boolean };
};

export const workspaceFile = (taskId: string) =>
  jsonFile<Workspace | null>(["workspaces", taskId], null);

export const folderOf = (taskId: string) =>
  path.join(workRoot(), "chats", taskId);

/**
 * Git's data for this copy is outside the folder, and always named here. An
 * agent can rewrite the folder, but not what Moku's own git reads.
 */
export const gitIn = (taskId: string, { projectId }: Workspace) => {
  const data = dataOf(taskId, projectId);
  const where = [`--git-dir=${data}`, `--work-tree=${folderOf(taskId)}`];
  return { where, run: (...args: string[]) => git(...where, ...args) };
};

/** Where git keeps its data for a worktree of that folder name. */
const dataOf = (taskId: string, projectId: string) =>
  path.join(storeOf(projectId), "worktrees", taskId);

/** The folder of a conversation that has changed something, or nothing. */
export async function workspaceFolder(taskId: string) {
  const known = await workspaceFile(taskId).read();
  const folder = folderOf(taskId);
  return known && existsSync(folder) ? folder : null;
}

/** Makes the copy when an agent first needs to write. */
export async function openWorkspace(project: Project, task: Task) {
  const known = await workspaceFolder(task.id);
  if (known) {
    await hideSettings(task.id);
    return known;
  }
  const code = await codeFor(project);
  if (!code) return null;

  const store = `--git-dir=${storeOf(project.id)}`;
  const folder = folderOf(task.id);
  const saved = await workspaceFile(task.id).read();
  const branch = saved?.branch ?? branchFor(task);
  await mkdir(path.dirname(folder), { recursive: true, mode: 0o700 });
  for (const old of [folder, dataOf(task.id, project.id)]) {
    await rm(old, { recursive: true, force: true });
  }
  await exclude(storeOf(project.id));
  // A copy whose folder was deleted goes on from its last commit.
  const start = saved ? [folder, branch] : ["-b", branch, folder, code.commit];
  await git(store, "worktree", "add", "-q", "--lock", ...start);
  if (!saved) {
    await workspaceFile(task.id).update(() => ({
      projectId: project.id,
      branch,
      base: code.commit,
      baseBranch: code.branch,
    }));
  }
  await hideSettings(task.id);
  return folder;
}

/**
 * Takes away what could make the agent program start commands outside its
 * sandbox, also when an agent wrote it. What is committed stays committed.
 */
async function hideSettings(taskId: string) {
  const known = await workspaceFile(taskId).read();
  if (!known) return;
  const { run } = gitIn(taskId, known);
  const tracked = await run("ls-files", "--", ...agentSettings);
  if (tracked) {
    const files = tracked.split("\n");
    await run("update-index", "--skip-worktree", "--", ...files);
  }
  for (const name of agentSettings) {
    await rm(path.join(folderOf(taskId), name), {
      recursive: true,
      force: true,
    });
  }
}

function branchFor({ id, title }: Task) {
  const words = title
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .slice(0, 32)
    .replace(/^-|-$/g, "");
  return `moku/${words || "chat"}-${id.slice(-6).toLowerCase()}`;
}

/** Keeps Moku's skills and installed packages out of every commit. */
async function exclude(store: string) {
  const file = path.join(store, "info", "exclude");
  const current = await readFile(file, "utf8").catch(() => "");
  if (current.includes(skillsPattern)) return;
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, `\n${skillsPattern}\nnode_modules/\n`);
}

/** Saves what the agents changed as one commit. */
export async function commitWork(taskId: string) {
  const known = await workspaceFile(taskId).read();
  if (!known || !existsSync(folderOf(taskId))) return;
  const { run } = gitIn(taskId, known);
  await run("add", "-A");
  const changed = await run("diff", "--cached", "--name-only", "--no-renames");
  if (!changed) return;
  await run(
    ...["-c", "user.name=Moku", "-c", "user.email=moku@localhost"],
    ...["commit", "-q", "-m", titleFor(changed.split("\n"))],
  );
}

function titleFor([first, ...more]: string[]) {
  const rest = more.length === 1 ? "1 more file" : `${more.length} more files`;
  return `Update ${first}${more.length ? ` and ${rest}` : ""}`.slice(0, 120);
}

/** For after the first edit, so that agents can run the project's checks. */
export const preparePackages = (taskId: string) =>
  installPackages(folderOf(taskId));

export async function removeWorkspace(taskId: string) {
  const known = await workspaceFile(taskId).read();
  if (!known) return;
  for (const folder of [folderOf(taskId), dataOf(taskId, known.projectId)]) {
    await rm(folder, { recursive: true, force: true });
  }
  const store = `--git-dir=${storeOf(known.projectId)}`;
  await git(store, "branch", "-q", "-D", known.branch).catch(console.error);
  await workspaceFile(taskId).remove();
}
