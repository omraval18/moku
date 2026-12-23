"use client";

import { useSyncExternalStore } from "react";
import type { AgentTag } from "../contract";

type Working = { agent: AgentTag; thought?: string };

const working = new Map<string, Working>();
const listeners = new Set<() => void>();

/** Who works on a task right now, or `null` once nobody does. */
export function setWorking(taskId: string, now: Working | null) {
  if (now) working.set(taskId, now);
  else working.delete(taskId);
  for (const notify of listeners) notify();
}

function useStore<T>(read: () => T | null) {
  return useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    read,
    () => null,
  );
}

export const useWorkingAgent = (taskId: string) =>
  useStore(() => working.get(taskId)?.agent ?? null);

/** What that agent thinks about, in a few words. */
export const useThought = (taskId: string) =>
  useStore(() => working.get(taskId)?.thought ?? null);
