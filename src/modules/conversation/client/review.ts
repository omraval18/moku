"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { tasksKey } from "@/modules/tasks/client";
import type { Task } from "@/modules/tasks/contract";
import { api } from "@/shared/api/client";

/** Makes the conversation that reviews a pull request. */
export function useReviewPull(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (number: number) =>
      api<Task>(`/projects/${projectId}/pulls/${number}/review`, {
        method: "POST",
      }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: tasksKey }),
  });
}

/** Puts the main agent's last message under the pull request on GitHub. */
export const usePostReview = (taskId: string) =>
  useMutation({
    mutationFn: () =>
      api<{ url: string }>(`/tasks/${taskId}/pull/review`, { method: "POST" }),
  });
