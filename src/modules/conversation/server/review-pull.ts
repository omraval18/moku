import "server-only";
import {
  changesOf,
  openPullWorkspace,
  removeWorkspace,
} from "@/modules/code/server";
import { postReview, pullDetails } from "@/modules/github/server";
import type { Project } from "@/modules/projects/contract";
import { getProject } from "@/modules/projects/server";
import type { Task } from "@/modules/tasks/contract";
import { createTask, deleteTask, getTask } from "@/modules/tasks/server";
import { AppError } from "@/shared/server";
import { readMessages } from "./history";
import { textOf } from "./preview";

/** A conversation about someone's pull request, with its code. */
export async function reviewPull(
  project: Project,
  number: number,
): Promise<Task> {
  const pull = await pullDetails(project.repo, number);
  const title = `Review #${number}: ${pull.title}`.slice(0, 120);
  const task = await createTask({ projectId: project.id, title });
  try {
    await openPullWorkspace(project, task, number, pull);
  } catch (error) {
    await removeWorkspace(task.id).catch(console.error);
    await deleteTask(task.id);
    throw error;
  }
  return task;
}

/** Puts the main agent's last message under the pull request. */
export async function sendReview(taskId: string) {
  const task = await getTask(taskId);
  const [project, { pull }, messages] = await Promise.all([
    getProject(task.projectId),
    changesOf(taskId),
    readMessages(taskId),
  ]);
  const last = messages.findLast(({ role }) => role === "assistant");
  const text = last ? textOf(last).trim() : "";
  if (!pull || !text) {
    throw new AppError("conflict", "There is no review to post yet.");
  }
  return postReview(project.repo, pull.number, text);
}
