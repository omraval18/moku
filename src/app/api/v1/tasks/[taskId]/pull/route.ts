import { publishChanges } from "@/modules/code/server";
import { isWriting } from "@/modules/conversation/server";
import { getProject } from "@/modules/projects/server";
import { getTask } from "@/modules/tasks/server";
import { AppError, route } from "@/shared/server";
import { taskParams } from "../params";

/** Opens the conversation's pull request, or brings it up to date. */
export const POST = route({ params: taskParams }, async ({ params }) => {
  const task = await getTask(params.taskId);
  if (isWriting(task.id)) {
    throw new AppError("conflict", "An agent is still changing the code.");
  }
  return publishChanges(await getProject(task.projectId), task);
});
