import { publishChanges } from "@/modules/code/server";
import { isReplying } from "@/modules/conversation/server";
import { getProject } from "@/modules/projects/server";
import { getTask } from "@/modules/tasks/server";
import { AppError, route } from "@/shared/server";
import { taskParams } from "../params";

/** Opens the conversation's pull request, or brings it up to date. */
export const POST = route({ params: taskParams }, async ({ params }) => {
  const task = await getTask(params.taskId);
  if (isReplying(task.id)) {
    throw new AppError("conflict", "The crew is still working on it.");
  }
  return publishChanges(await getProject(task.projectId), task);
});
