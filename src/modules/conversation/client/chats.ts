import { Chat } from "@ai-sdk/react";
import type { QueryClient } from "@tanstack/react-query";
import { DefaultChatTransport } from "ai";
import { setWorkingAgent } from "@/modules/agents/client";
import { tasksKey } from "@/modules/tasks/client";
import { apiFetch } from "@/shared/api/client";
import { API_BASE } from "@/shared/api/contract";
import type { ChatModel, MokuMessage, SendMessageBody } from "../contract";

export const messagesPath = (taskId: string) => `/tasks/${taskId}/messages`;
export const messagesKey = (taskId: string) => ["messages", taskId];

type Chats = Map<string, Chat<MokuMessage>>;
const chatsByClient = new WeakMap<QueryClient, Chats>();

/** Goes with every message, so a retry can use another model. */
export const requestWith = (model?: ChatModel) => ({
  body: model && { model: { provider: model.provider, id: model.id } },
});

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
      prepareSendMessagesRequest: ({ messages, body }) => {
        const message = messages[messages.length - 1];
        return { body: { message, ...body } satisfies SendMessageBody };
      },
    }),
    onData: (part) => {
      if (part.type === "data-working") setWorkingAgent(taskId, part.data);
    },
    onFinish: ({ messages, isError }) => {
      setWorkingAgent(taskId, null);
      if (!isError) queryClient.setQueryData(messagesKey(taskId), messages);
      queryClient.invalidateQueries({ queryKey: tasksKey });
    },
  });
}
