"use client";

import { queryOptions, useQueryClient } from "@tanstack/react-query";
import { useCallback } from "react";
import { api } from "@/shared/api/client";
import type { MokuMessage } from "../contract";
import { useChatModel } from "./chat-model";
import {
  type ConversationRef,
  chatFor,
  idOf,
  messagesKey,
  messagesPath,
  requestWith,
} from "./chats";

export const historyQuery = (ref: ConversationRef) =>
  queryOptions({
    queryKey: messagesKey(idOf(ref)),
    queryFn: ({ signal }) => api<MokuMessage[]>(messagesPath(ref), { signal }),
  });

/** Loads a conversation before it is opened. */
export function usePrefetchConversation() {
  const queryClient = useQueryClient();
  return useCallback(
    (taskId: string) => {
      queryClient.prefetchQuery(historyQuery({ taskId }));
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
      return chatFor(queryClient, { taskId }).sendMessage(
        { text, metadata: { createdAt: new Date().toISOString() } },
        requestWith(model),
      );
    },
    [queryClient, model],
  );
}
