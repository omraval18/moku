import { changesOf } from "@/modules/code/server";
import { getTask } from "@/modules/tasks/server";
import { route } from "@/shared/server";
import { taskParams } from "../params";

export const GET = route({ params: taskParams }, async ({ params }) => {
  const task = await getTask(params.taskId);
  return changesOf(task.id);
});
