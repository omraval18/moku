import type { Chat } from "@ai-sdk/react";
import type { ChatRequestOptions } from "ai";
import type { MokuMessage } from "../contract";

// Per tab, so two tabs never send the same waiting message.
const keyOf = (chat: Chat<MokuMessage>) => `moku-queue-${chat.id}`;
const restored = new WeakSet<Chat<MokuMessage>>();

/** Remembers the waiting messages, so a reload does not lose them. */
export function keepQueue(chat: Chat<MokuMessage>) {
  if (!restored.has(chat)) return;
  const waiting = chat.experimental_queuedMessages;
  if (waiting.length) {
    sessionStorage.setItem(keyOf(chat), JSON.stringify(waiting));
  } else sessionStorage.removeItem(keyOf(chat));
}

/** Puts the messages from before a reload back, once per chat. */
export function restoreQueue(
  chat: Chat<MokuMessage>,
  options: ChatRequestOptions,
) {
  if (restored.has(chat)) return;
  restored.add(chat);
  const saved = sessionStorage.getItem(keyOf(chat));
  const waiting: MokuMessage[] = saved ? JSON.parse(saved) : [];
  const isNew = ({ id }: MokuMessage) =>
    !chat.messages.some((message) => message.id === id);
  for (const message of waiting.filter(isNew)) {
    void chat.sendMessage(message, options);
  }
}

/** The SDK drops waiting messages on a retry, so they line up again. */
export function retryWithQueue(
  chat: Chat<MokuMessage>,
  options: ChatRequestOptions,
) {
  const waiting = chat.experimental_queuedMessages;
  const retry = chat.regenerate(options);
  for (const message of waiting) void chat.sendMessage(message, options);
  return retry;
}
