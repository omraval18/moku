import { useQuery } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { Task } from "../contract";

export const tasksKey = ["tasks"];

/** The inbox. Polls while the tab is visible so a night run shows live. */
export function useTasks() {
  return useQuery({
    queryKey: tasksKey,
    queryFn: ({ signal }) => api<Task[]>("/tasks", { signal }),
    refetchInterval: 5_000,
  });
}
