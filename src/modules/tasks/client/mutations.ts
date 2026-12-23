import {
  type QueryClient,
  useMutation,
  useQueryClient,
} from "@tanstack/react-query";
import { toast } from "sonner";
import { api } from "@/shared/api/client";
import type { CreateTask, Task, UpdateTask } from "../contract";
import { tasksKey } from "./queries";

type Change = (tasks: Task[]) => Task[];

/** Applies a change to the cached inbox now and returns the way back. */
async function applyNow(queryClient: QueryClient, change: Change) {
  await queryClient.cancelQueries({ queryKey: tasksKey });
  const before = queryClient.getQueryData<Task[]>(tasksKey);
  queryClient.setQueryData<Task[]>(tasksKey, (tasks) => tasks && change(tasks));
  return () => queryClient.setQueryData(tasksKey, before);
}

function useOptimisticMutation<Input>(
  mutationFn: (input: Input) => Promise<unknown>,
  change: (input: Input) => Change,
  failure: string,
) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn,
    onMutate: (input: Input) => applyNow(queryClient, change(input)),
    onError: (error, _input, undo) => {
      undo?.();
      toast.error(failure, { description: error.message });
    },
    onSettled: () => queryClient.invalidateQueries({ queryKey: tasksKey }),
  });
}

export function useUpdateTask() {
  return useOptimisticMutation(
    ({ id, ...patch }: UpdateTask & { id: string }) =>
      api<Task>(`/tasks/${id}`, { method: "PATCH", json: patch }),
    ({ id, settled, ...fields }) => {
      const settledAt = settled ? new Date().toISOString() : null;
      return (tasks) =>
        tasks.map((task) =>
          task.id === id
            ? {
                ...task,
                ...fields,
                ...(settled !== undefined && { settledAt }),
              }
            : task,
        );
    },
    "Couldn't update the task",
  );
}

export function useDeleteTask() {
  return useOptimisticMutation(
    (id: string) => api<void>(`/tasks/${id}`, { method: "DELETE" }),
    (id) => (tasks) => tasks.filter((task) => task.id !== id),
    "Couldn't delete the task",
  );
}

export function useCreateTask() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: CreateTask) =>
      api<Task>("/tasks", { method: "POST", json: input }),
    onSuccess: async (task) => {
      await queryClient.cancelQueries({ queryKey: tasksKey });
      queryClient.setQueryData<Task[]>(tasksKey, (tasks = []) => [
        task,
        ...tasks,
      ]);
    },
  });
}
