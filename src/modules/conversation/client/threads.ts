"use client";

import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { changesKey } from "@/modules/code/client";
import { api } from "@/shared/api/client";
import { isActive, type ThreadList } from "../contract";
import { replyPath, threadsKey } from "./chats";

/** The threads of a task. Looks often while something is going on. */
export function useThreads(taskId: string) {
  return useQuery({
    queryKey: threadsKey(taskId),
    queryFn: ({ signal }) =>
      api<ThreadList>(`/tasks/${taskId}/threads`, { signal }),
    refetchInterval: ({ state }) =>
      state.data?.isReplying || state.data?.threads.some(isActive)
        ? 1_000
        : 5_000,
  });
}

export function useStopThread(taskId: string) {
  const queryClient = useQueryClient();
  return async (threadId: string) => {
    await api(replyPath({ taskId, threadId }), { method: "DELETE" });
    await queryClient.invalidateQueries({ queryKey: threadsKey(taskId) });
  };
}

/** What the threads change shows up while they work. */
export function useFreshChanges(taskId: string) {
  const queryClient = useQueryClient();
  const { data } = useThreads(taskId);
  const writers = data?.threads
    .filter((thread) => thread.writes)
    .map(({ id, state }) => `${id}:${state}`)
    .join();
  useEffect(() => {
    if (writers) {
      queryClient.invalidateQueries({ queryKey: changesKey(taskId) });
    }
  }, [writers, queryClient, taskId]);
  return Boolean(data?.threads.some((t) => t.writes && isActive(t)));
}

export const threadPath = (taskId: string, threadId: string) =>
  `/t/${taskId}?thread=${threadId}`;
