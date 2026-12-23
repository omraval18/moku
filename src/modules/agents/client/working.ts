"use client";

import { useSyncExternalStore } from "react";
import type { AgentTag } from "../contract";

const working = new Map<string, AgentTag>();
const listeners = new Set<() => void>();

/** Who works on a task right now, or `null` once nobody does. */
export function setWorkingAgent(taskId: string, agent: AgentTag | null) {
  if (agent) working.set(taskId, agent);
  else working.delete(taskId);
  for (const notify of listeners) notify();
}

export const useWorkingAgent = (taskId: string) =>
  useSyncExternalStore(
    (notify) => {
      listeners.add(notify);
      return () => {
        listeners.delete(notify);
      };
    },
    () => working.get(taskId) ?? null,
    () => null,
  );
