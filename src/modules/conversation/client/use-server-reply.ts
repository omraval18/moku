"use client";

import type { Chat } from "@ai-sdk/react";
import { useEffect } from "react";
import { isActive, type MokuMessage } from "../contract";
import type { ConversationRef } from "./chats";
import { useThreads } from "./threads";

const joining = new WeakSet<Chat<MokuMessage>>();

/**
 * Shows replies nobody on this page asked for: a report of the main agent, or
 * work a thread was given.
 */
export function useServerReply(
  { taskId, threadId }: ConversationRef,
  chat: Chat<MokuMessage>,
  isReady: boolean,
  refetch: () => Promise<{ data?: MokuMessage[] }>,
) {
  const { data } = useThreads(taskId);
  const thread = data?.threads.find(({ id }) => id === threadId);
  const isRunning = threadId
    ? Boolean(thread && isActive(thread))
    : Boolean(data?.isReplying);
  /** Changes when there is something new to read. */
  const revision = threadId
    ? thread && `${thread.state}:${thread.endedAt}`
    : data?.lastId;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `revision` asks for another read
  useEffect(() => {
    if (!isReady || chat.status !== "ready" || joining.has(chat)) return;
    const read = async () => {
      joining.add(chat);
      const { data } = await refetch();
      if (data && chat.status === "ready") chat.messages = data;
      joining.delete(chat);
      if (isRunning && chat.status === "ready") await chat.resumeStream();
    };
    void read();
  }, [isRunning, revision, isReady, chat, refetch]);

  return isRunning;
}
