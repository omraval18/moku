"use client";

import { useChat } from "@ai-sdk/react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { api } from "@/shared/api/client";
import { useChatModel } from "./chat-model";
import { type ConversationRef, chatFor, replyPath, requestWith } from "./chats";
import {
  historyQuery,
  usePrefetchConversation,
  useSendMessage,
} from "./outside";
import { keepQueue, restoreQueue, retryWithQueue } from "./queue";

import { usePostReview, useReviewPull } from "./review";
import { useServerReply } from "./use-server-reply";

export {
  useChatModel,
  usePostReview,
  usePrefetchConversation,
  useReviewPull,
  useSendMessage,
};
export type { ConversationRef };
export {
  threadPath,
  useFreshChanges,
  useStopThread,
  useThreads,
} from "./threads";

/** `isLive` keeps reading the history while a job may write to it. */
export function useConversation(ref: ConversationRef, isLive: boolean) {
  const queryClient = useQueryClient();
  const { model } = useChatModel();
  const chat = chatFor(queryClient, ref);
  const { messages, status, error, experimental_queuedMessages } = useChat({
    chat,
    throttle: 50,
  });
  const history = useQuery({
    ...historyQuery(ref),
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
        part.type !== "data-thread" &&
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

  const isRemote = useServerReply(ref, chat, checked === chat, refetch);

  /** Leaving the page does not stop the crew, so stopping is its own call. */
  const stop = async () => {
    await chat.stop();
    await api(replyPath(ref), { method: "DELETE" });
  };

  return {
    messages,
    error,
    stop,
    /** Sends to this conversation, also a thread's. */
    send: (text: string) =>
      chat.sendMessage(
        { text, metadata: { createdAt: new Date().toISOString() } },
        requestWith(model),
      ),
    queued: experimental_queuedMessages,
    unqueue: chat.experimental_removeQueuedMessage,
    sendNow: async (id: string) => {
      if (isBusy) await stop();
      await chat.experimental_sendQueuedMessageNow(id);
    },
    retry: () => retryWithQueue(chat, requestWith(model)),
    isWaiting: status === "submitted",
    isBusy,
    /** The server writes a reply this page has not joined yet. */
    isRemote,
    /** The last message has no reply and none is coming. */
    isUnanswered:
      Boolean(isUnanswered) &&
      !isRemote &&
      status === "ready" &&
      checked === chat,
    /** Moku itself stopped in the middle of the reply. */
    isBroken,
    isLoading: history.isPending && messages.length === 0,
    loadError: messages.length === 0 ? history.error : null,
    reload: history.refetch,
  };
}
