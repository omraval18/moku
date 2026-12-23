"use client";

import { useChat } from "@ai-sdk/react";
import { queryOptions, useQuery, useQueryClient } from "@tanstack/react-query";
import { useCallback, useEffect, useState } from "react";
import { api } from "@/shared/api/client";
import type { MokuMessage } from "../contract";
import { useChatModel } from "./chat-model";
import {
  chatFor,
  messagesKey,
  messagesPath,
  replyPath,
  requestWith,
} from "./chats";
import { keepQueue, restoreQueue, retryWithQueue } from "./queue";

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
  const { messages, status, error, experimental_queuedMessages } = useChat({
    chat,
    throttle: 50,
  });
  const history = useQuery({
    ...historyQuery(taskId),
    refetchInterval: isLive && 5_000,
  });
  const { refetch } = history;
  /** The chat that is known to have no reply running on the server. */
  const [checked, setChecked] = useState<typeof chat>();
  const isBusy = status === "submitted" || status === "streaming";
  const last = messages.at(-1);
  const isBroken = Boolean(last?.metadata?.isDraft);
  const isUnanswered =
    isBroken ||
    last?.role === "user" ||
    last?.parts.every(
      (part) =>
        part.type !== "data-step" &&
        (part.type !== "text" || !part.text.trim()),
    );

  useEffect(() => {
    if (!history.data || chat.status !== "ready") return;
    chat.messages = history.data;
    if (checked === chat) return;
    const check = async () => {
      // A reply may still be on its way from before a reload.
      if (chat.lastMessage?.role === "user") {
        await chat.resumeStream();
        // It may also have ended just before we asked.
        if (chat.lastMessage?.role === "user") await refetch();
      }
      setChecked(chat);
    };
    void check();
  }, [history.data, chat, checked, refetch]);

  useEffect(() => {
    if (isBusy || checked === chat) restoreQueue(chat, requestWith(model));
  }, [isBusy, checked, chat, model]);

  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when the queue changes
  useEffect(() => keepQueue(chat), [chat, experimental_queuedMessages]);

  /** Leaving the page does not stop the crew, so stopping is its own call. */
  const stop = async () => {
    await chat.stop();
    await api(replyPath(taskId), { method: "DELETE" });
  };

  return {
    messages,
    error,
    stop,
    queued: experimental_queuedMessages,
    unqueue: chat.experimental_removeQueuedMessage,
    sendNow: async (id: string) => {
      if (isBusy) await stop();
      await chat.experimental_sendQueuedMessageNow(id);
    },
    retry: () => retryWithQueue(chat, requestWith(model)),
    isWaiting: status === "submitted",
    isBusy,
    /** The last message has no reply and none is coming. */
    isUnanswered:
      Boolean(isUnanswered) && status === "ready" && checked === chat,
    /** Moku itself stopped in the middle of the reply. */
    isBroken,
    isLoading: history.isPending && messages.length === 0,
    loadError: messages.length === 0 ? history.error : null,
    reload: history.refetch,
  };
}
