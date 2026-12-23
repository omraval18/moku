import { deleteConversation } from "@/modules/conversation/server";
import { updateTaskSchema } from "@/modules/tasks/contract";
import { getTask, updateTask } from "@/modules/tasks/server";
import { route } from "@/shared/server";
import { taskParams } from "./params";

export const GET = route({ params: taskParams }, ({ params }) =>
  getTask(params.taskId),
);

export const PATCH = route(
  { params: taskParams, body: updateTaskSchema },
  ({ params, body }) => updateTask(params.taskId, body),
);

export const DELETE = route({ params: taskParams }, ({ params }) =>
  deleteConversation(params.taskId),
);
