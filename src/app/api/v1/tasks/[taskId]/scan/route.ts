import { getProject } from "@/modules/projects/server";
import { forgetScan, scanPull } from "@/modules/sonar/server";
import { getTask } from "@/modules/tasks/server";
import { route } from "@/shared/server";
import { taskParams } from "../params";

const scan = async (taskId: string) => {
  const task = await getTask(taskId);
  return scanPull(await getProject(task.projectId), task.id);
};

export const GET = route({ params: taskParams }, ({ params }) =>
  scan(params.taskId),
);

export const POST = route({ params: taskParams }, async ({ params }) => {
  await forgetScan(params.taskId);
  return scan(params.taskId);
});
