import "server-only";
import { alive } from "./live";

type Lane = { tail: Promise<unknown>; size: number };
const lanes = alive("lanes", () => new Map<string, Lane>());

/**
 * Agents that may write share their task's copy of the project, so they take
 * turns in the order they joined.
 */
export function joinLane(taskId: string) {
  const lane = lanes.get(taskId) ?? { tail: Promise.resolve(), size: 0 };
  lanes.set(taskId, lane);
  const done = Promise.withResolvers<void>();
  const ready = lane.tail;
  lane.tail = Promise.all([ready, done.promise]);
  lane.size++;
  let hasLeft = false;
  return {
    ready,
    leave() {
      if (hasLeft) return;
      hasLeft = true;
      done.resolve();
      if (--lane.size === 0) lanes.delete(taskId);
    },
  };
}

/** An agent is changing the code, or waits for its turn to. */
export const isWriting = (taskId: string) => lanes.has(taskId);
