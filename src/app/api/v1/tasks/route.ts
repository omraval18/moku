import { createTaskSchema, listTasksSchema } from "@/modules/tasks/contract";
import { createTask, listTasks } from "@/modules/tasks/server";
import { route } from "@/shared/server";

export const GET = route({ query: listTasksSchema }, ({ query }) =>
  listTasks(query),
);

export const POST = route(
  { body: createTaskSchema },
  ({ body }) => createTask(body),
  201,
);
