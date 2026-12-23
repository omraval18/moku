"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/shared/api/client";
import type { Changes, ProjectCode } from "../contract";

const codeKey = (projectId: string) => ["code", projectId];
const codePath = (projectId: string) => `/projects/${projectId}/code`;

/** Polls only while the first download runs. */
export const useProjectCode = (projectId: string) =>
  useQuery({
    queryKey: codeKey(projectId),
    queryFn: ({ signal }) => api<ProjectCode>(codePath(projectId), { signal }),
    staleTime: 60_000,
    refetchInterval: ({ state }) =>
      state.data?.state === "loading" ? 1_500 : false,
  });

export function useRefreshCode(projectId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<ProjectCode>(codePath(projectId), { method: "POST" }),
    onSuccess: (code) => queryClient.setQueryData(codeKey(projectId), code),
  });
}

export const changesKey = (taskId: string) => ["changes", taskId];

export const useChanges = (taskId: string) =>
  useQuery({
    queryKey: changesKey(taskId),
    queryFn: ({ signal }) =>
      api<Changes>(`/tasks/${taskId}/changes`, { signal }),
    staleTime: 30_000,
  });

/** Pushes the branch and opens its pull request, or updates it. */
export function usePublishChanges(taskId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () => api<Changes>(`/tasks/${taskId}/pull`, { method: "POST" }),
    onSuccess: (changes) =>
      queryClient.setQueryData(changesKey(taskId), changes),
  });
}
