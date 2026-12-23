"use client";

import { useSyncExternalStore } from "react";
import { type ChatModelId, chatModelIds, defaultChatModel } from "../contract";

const storageKey = "moku-chat-model";
const listeners = new Set<() => void>();
let chosen: ChatModelId | undefined;

/** The model for the next message. The choice is remembered in this browser. */
export function currentChatModel(): ChatModelId {
  chosen ??= readStored() ?? defaultChatModel;
  return chosen;
}

export function useChatModel() {
  const model = useSyncExternalStore(
    subscribe,
    currentChatModel,
    () => defaultChatModel,
  );
  return [model, setChatModel] as const;
}

function setChatModel(model: ChatModelId) {
  chosen = model;
  try {
    localStorage.setItem(storageKey, model);
  } catch {
    // Storage can be blocked. The choice then lasts until a reload.
  }
  for (const notify of listeners) notify();
}

function readStored() {
  try {
    const stored = localStorage.getItem(storageKey);
    return chatModelIds.find((id) => id === stored);
  } catch {
    return undefined;
  }
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
