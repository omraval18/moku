"use client";

export { useCreateTask, useDeleteTask, useUpdateTask } from "./mutations";
export { tasksKey, useTasks } from "./queries";
export { titleFrom } from "./title";

export const taskPath = (id: string) => `/t/${id}`;
