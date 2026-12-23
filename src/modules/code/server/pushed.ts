import "server-only";
import { git } from "./git";
import { storeOf } from "./snapshot";
import { gitIn, type Workspace, workspaceFile } from "./workspace";

/** The name GitHub knows the branch by. */
export const remoteBranch = ({ branch, reviewed }: Workspace) =>
  reviewed?.branch ?? branch;

/** Remembers here which commit GitHub has. */
export const pushedRef = (branch: string) => `refs/moku/pushed/${branch}`;

/** The commit of a conversation that GitHub has, or nothing. */
export const pushedCommit = (taskId: string, known: Workspace) =>
  gitIn(taskId, known)
    .run("rev-parse", "-q", "--verify", pushedRef(known.branch))
    .catch(() => "");

/** The pull request of a conversation, as it is on GitHub. */
export async function pushedWork(taskId: string) {
  const known = await workspaceFile(taskId).read();
  if (!known?.pull) return null;
  const commit = await pushedCommit(taskId, known);
  const { baseBranch: base, pull } = known;
  const branch = remoteBranch(known);
  return commit ? { commit, branch, base, number: pull.number } : null;
}

/** A clone of its own for a tool that needs git, with both branches. */
export async function copyPushed(taskId: string, folder: string) {
  const known = await workspaceFile(taskId).read();
  if (!known) throw new Error("The conversation is gone");
  const { projectId, branch, base, baseBranch } = known;
  await git("init", "-q", "-b", "scan", folder);
  const here = ["-C", folder];
  // Moku keeps no old history, and git asks before it takes that over.
  const source = [...here, "fetch", "-q", "--no-tags", "--update-shallow"];
  const remote = remoteBranch(known);
  const wanted = `${pushedRef(branch)}:refs/heads/${remote}`;
  await git(...source, storeOf(projectId), wanted);
  await git(...here, "update-ref", `refs/heads/${baseBranch}`, base);
  await git(...here, "checkout", "-q", remote);
}
