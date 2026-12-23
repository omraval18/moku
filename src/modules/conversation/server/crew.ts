import "server-only";
import { loadCrew } from "@/modules/agents/server";
import { getProject } from "@/modules/projects/server";
import { getTask } from "@/modules/tasks/server";
import type { ChatModel } from "../contract";
import { workplaceFor } from "./workplace";

/** A task with its project and crew, and where they work. */
export async function loadWork(taskId: string, model?: ChatModel) {
  const task = await getTask(taskId);
  const project = await getProject(task.projectId);
  const { main, subagents } = await loadCrew(project.id);
  const place = () => workplaceFor(project, task, [main, ...subagents], model);
  return { task, project, main, subagents, place };
}
