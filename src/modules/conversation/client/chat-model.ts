"use client";

import { useSyncExternalStore } from "react";
import { useModels } from "@/modules/accounts/client";

const storageKey = "moku-chat-model";
const listeners = new Set<() => void>();
let chosen: string | null | undefined;

const keyOf = (model: { provider: string; id: string }) =>
  `${model.provider}/${model.id}`;

/**
 * The models of the connected plans and the one that answers next. The choice
 * is remembered in this browser, and skipped while its plan is not connected.
 */
export function useChatModel() {
  const { data: models, error } = useModels();
  const key = useSyncExternalStore(subscribe, readChoice, () => null);
  const model = models?.find((m) => keyOf(m) === key) ?? models?.[0];
  return { models, model, error, setModel: choose };
}

function readChoice() {
  if (chosen === undefined) {
    try {
      chosen = localStorage.getItem(storageKey);
    } catch {
      chosen = null;
    }
  }
  return chosen;
}

function choose(model: { provider: string; id: string }) {
  chosen = keyOf(model);
  try {
    localStorage.setItem(storageKey, chosen);
  } catch {
    // Storage can be blocked. The choice then lasts until a reload.
  }
  for (const notify of listeners) notify();
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  return () => {
    listeners.delete(notify);
  };
}
