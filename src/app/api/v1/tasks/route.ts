import { workingTasks } from "@/modules/conversation/server";
import { createTaskSchema, listTasksSchema } from "@/modules/tasks/contract";
import { createTask, listTasks } from "@/modules/tasks/server";
import { route } from "@/shared/server";

export const GET = route({ query: listTasksSchema }, async ({ query }) => {
  const tasks = await listTasks(query);
  const working = workingTasks();
  return tasks.map((task) => ({ ...task, working: working.get(task.id) }));
});

export const POST = route(
  { body: createTaskSchema },
  ({ body }) => createTask(body),
  201,
);
