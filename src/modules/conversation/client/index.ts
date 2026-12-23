"use client";

import { useChat } from "@ai-sdk/react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect } from "react";
import { api } from "@/shared/api/client";
import type { MokuMessage } from "../contract";
import { useChatModel } from "./chat-model";
import { chatFor, messagesKey, messagesPath, requestWith } from "./chats";

export { useChatModel };

const historyQuery = (taskId: string) =>
  queryOptions({
    queryKey: messagesKey(taskId),
    queryFn: ({ signal }) =>
      api<MokuMessage[]>(messagesPath(taskId), { signal }),
  });

/** Loads a conversation before it is opened. */
export function usePrefetchConversation() {
  const queryClient = useQueryClient();
  return useCallback(
    (taskId: string) => {
      queryClient.prefetchQuery(historyQuery(taskId));
    },
    [queryClient],
  );
}

/** Sends a message to a task, whether or not its conversation is on screen. */
export function useSendMessage() {
  const queryClient = useQueryClient();
  const { model } = useChatModel();
  return useCallback(
    (taskId: string, text: string) => {
      // A history that was read before this message must not replace it.
      queryClient.cancelQueries({ queryKey: messagesKey(taskId) });
      return chatFor(queryClient, taskId).sendMessage(
        { text, metadata: { createdAt: new Date().toISOString() } },
        requestWith(model),
      );
    },
    [queryClient, model],
  );
}

/** `isLive` keeps reading the history while a job may write to it. */
export function useConversation(taskId: string, isLive: boolean) {
  const queryClient = useQueryClient();
  const { model } = useChatModel();
  const chat = chatFor(queryClient, taskId);
  const { messages, status, error, stop, regenerate } = useChat({
    chat,
    throttle: 50,
  });
  const history = useQuery({
    ...historyQuery(taskId),
    refetchInterval: isLive && 5_000,
  });

  useEffect(() => {
    if (history.data && chat.status === "ready") chat.messages = history.data;
  }, [history.data, chat]);

  return {
    messages,
    error,
    stop,
    retry: () => regenerate(requestWith(model)),
    isWaiting: status === "submitted",
    isBusy: status === "submitted" || status === "streaming",
    isLoading: history.isPending && messages.length === 0,
    loadError: messages.length === 0 ? history.error : null,
    reload: history.refetch,
  };
}
