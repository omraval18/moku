import "server-only";
import { getProject } from "@/modules/projects/server";
import { AppError, jsonFile, newId } from "@/shared/server";
import type { CreateTask, Task, UpdateTask } from "../contract";

const tasks = () => jsonFile<Task[]>(["tasks"], []);

/** Newest activity first. */
export async function listTasks({ projectId }: { projectId?: string } = {}) {
  const all = await tasks().read();
  return all
    .filter((task) => !projectId || task.projectId === projectId)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function getTask(id: string): Promise<Task> {
  return findTask(await tasks().read(), id);
}

export async function createTask(input: CreateTask): Promise<Task> {
  await getProject(input.projectId);
  const now = new Date().toISOString();
  const task: Task = {
    ...input,
    id: newId(),
    state: "idle",
    preview: "",
    unread: false,
    settledAt: null,
    job: null,
    createdAt: now,
    updatedAt: now,
  };
  await tasks().update((all) => [...all, task]);
  return task;
}

/** Leaves `updatedAt` alone: reading or settling a task must not reorder the inbox. */
export function updateTask(
  id: string,
  { settled, ...fields }: UpdateTask,
): Promise<Task> {
  return changeTask(id, (task) => ({
    ...task,
    ...fields,
    settledAt:
      settled === undefined ? task.settledAt : settledAt(task, settled),
  }));
}

/** Records new activity in the task's conversation and moves it to the top. */
export function recordActivity(
  id: string,
  activity: Pick<Task, "preview" | "unread">,
): Promise<Task> {
  const updatedAt = new Date().toISOString();
  return changeTask(id, (task) => ({ ...task, ...activity, updatedAt }));
}

/** Removes the task only. `deleteConversation` also removes its messages. */
export async function deleteTask(id: string): Promise<void> {
  await tasks().update((all) => {
    const task = findTask(all, id);
    return all.filter((item) => item !== task);
  });
}

async function changeTask(id: string, change: (task: Task) => Task) {
  const all = await tasks().update((current) => {
    const task = findTask(current, id);
    return current.map((item) => (item === task ? change(task) : item));
  });
  return findTask(all, id);
}

function findTask(all: Task[], id: string): Task {
  const task = all.find((item) => item.id === id);
  if (!task) throw new AppError("not_found", "Task not found");
  return task;
}

function settledAt(task: Task, settled: boolean) {
  return settled ? (task.settledAt ?? new Date().toISOString()) : null;
}
