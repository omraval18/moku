import { Chat } from "@ai-sdk/react";
import type { QueryClient } from "@tanstack/react-query";
import { DefaultChatTransport } from "ai";
import { tasksKey } from "@/modules/tasks/client";
import { apiFetch } from "@/shared/api/client";
import { API_BASE } from "@/shared/api/contract";
import type { MokuMessage, SendMessageBody } from "../contract";
import { currentChatModel } from "./chat-model";

export const messagesPath = (taskId: string) => `/tasks/${taskId}/messages`;
export const messagesKey = (taskId: string) => ["messages", taskId];

type Chats = Map<string, Chat<MokuMessage>>;
const chatsByClient = new WeakMap<QueryClient, Chats>();

/** One chat per task that outlives its screen, so a reply keeps streaming while you read another task. */
export function chatFor(queryClient: QueryClient, taskId: string) {
  const chats: Chats = chatsByClient.get(queryClient) ?? new Map();
  chatsByClient.set(queryClient, chats);
  const chat = chats.get(taskId) ?? createChat(queryClient, taskId);
  chats.set(taskId, chat);
  return chat;
}

function createChat(queryClient: QueryClient, taskId: string) {
  return new Chat<MokuMessage>({
    id: taskId,
    messages: queryClient.getQueryData(messagesKey(taskId)),
    transport: new DefaultChatTransport({
      api: `${API_BASE}${messagesPath(taskId)}`,
      fetch: apiFetch,
      prepareSendMessagesRequest: ({ messages }) => {
        const message = messages[messages.length - 1];
        const model = currentChatModel();
        return { body: { message, model } satisfies SendMessageBody };
      },
    }),
    onFinish: ({ messages, isError }) => {
      if (!isError) queryClient.setQueryData(messagesKey(taskId), messages);
      queryClient.invalidateQueries({ queryKey: tasksKey });
    },
  });
}
