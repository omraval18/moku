import { Chat } from "@ai-sdk/react";
import type { QueryClient } from "@tanstack/react-query";
import { DefaultChatTransport } from "ai";
import { setWorking } from "@/modules/agents/client";
import { changesKey } from "@/modules/code/client";
import { tasksKey } from "@/modules/tasks/client";
import { apiFetch } from "@/shared/api/client";
import { API_BASE } from "@/shared/api/contract";
import type { ChatModel, MokuMessage, SendMessageBody } from "../contract";
import { keepQueue } from "./queue";

/** The main conversation of a task, or one of its threads. */
export type ConversationRef = { taskId: string; threadId?: string };

export const idOf = ({ taskId, threadId }: ConversationRef) =>
  threadId ?? taskId;
const pathOf = ({ taskId, threadId }: ConversationRef) =>
  threadId ? `/tasks/${taskId}/threads/${threadId}` : `/tasks/${taskId}`;
export const messagesPath = (ref: ConversationRef) => `${pathOf(ref)}/messages`;
export const replyPath = (ref: ConversationRef) => `${pathOf(ref)}/reply`;
export const messagesKey = (id: string) => ["messages", id];
export const threadsKey = (taskId: string) => ["threads", taskId];

type Chats = Map<string, Chat<MokuMessage>>;
const chatsByClient = new WeakMap<QueryClient, Chats>();

/** Goes with every message, so a retry can use another model. */
export const requestWith = (model?: ChatModel) => ({
  body: model && { model: { provider: model.provider, id: model.id } },
});

/** One chat per conversation that outlives its screen, so a reply keeps streaming while you read another one. */
export function chatFor(queryClient: QueryClient, ref: ConversationRef) {
  const chats: Chats = chatsByClient.get(queryClient) ?? new Map();
  chatsByClient.set(queryClient, chats);
  const chat = chats.get(idOf(ref)) ?? createChat(queryClient, ref);
  chats.set(idOf(ref), chat);
  return chat;
}

function createChat(queryClient: QueryClient, ref: ConversationRef) {
  const id = idOf(ref);
  const refreshThreads = () =>
    queryClient.invalidateQueries({ queryKey: threadsKey(ref.taskId) });
  const chat = new Chat<MokuMessage>({
    id,
    // Messages sent during a reply wait for its end.
    experimental_queue: true,
    messages: queryClient.getQueryData(messagesKey(id)),
    transport: new DefaultChatTransport({
      api: `${API_BASE}${messagesPath(ref)}`,
      fetch: apiFetch,
      prepareSendMessagesRequest: ({ messages, body }) => {
        const message = messages[messages.length - 1];
        return { body: { message, ...body } satisfies SendMessageBody };
      },
      prepareReconnectToStreamRequest: () => ({
        api: `${API_BASE}${replyPath(ref)}`,
      }),
    }),
    onData: (part) => {
      if (part.type === "data-thread") refreshThreads();
      if (part.type !== "data-working") return;
      setWorking(id, part.data);
      // The next message has just left the queue, perhaps with no screen open.
      keepQueue(chat);
    },
    onFinish: ({ messages, isError }) => {
      setWorking(id, null);
      if (!isError) queryClient.setQueryData(messagesKey(id), messages);
      refreshThreads();
      queryClient.invalidateQueries({ queryKey: changesKey(ref.taskId) });
      queryClient.invalidateQueries({ queryKey: tasksKey });
    },
  });
  return chat;
}
