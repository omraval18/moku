import "server-only";
import type { CrewMember } from "@/modules/agents/server";
import { type Actions, isNamed } from "./actions";
import type { Order } from "./dispatch";
import { readThreads, stopRuns } from "./threads";
import type { Workplace } from "./workplace";

/**
 * Whom the main agent may hand work to. It takes a thread of its own when
 * only it could change the code, because it never does so while it talks.
 */
export const helpersOf = (
  main: CrewMember,
  subagents: CrewMember[],
  { canWrite }: Workplace,
) =>
  subagents.some(canWrite) || !canWrite(main)
    ? subagents
    : [...subagents, main];

/** Turns the main agent's JSON into orders, and stops what it names. */
export async function ordersFrom(
  taskId: string,
  { handoffs, followUps, stop }: Actions,
  crew: CrewMember[],
  helpers: CrewMember[],
) {
  const threads = await readThreads(taskId);
  const numbered = (number: number) =>
    threads.find((thread) => thread.number === number);
  const stopped = stop.flatMap((number) => numbered(number) ?? []);
  for (const { id } of stopped) void stopRuns(id).catch(console.error);
  const more: Order[] = followUps.flatMap(({ thread: number, message }) => {
    const thread = numbered(number);
    const agent = crew.find(({ id }) => id === thread?.agent.id);
    return agent && thread ? [{ agent, thread, text: message }] : [];
  });
  const fresh: Order[] = helpers.flatMap((agent) => {
    const found = handoffs.find((item) => isNamed(agent, item.agent));
    return found ? [{ agent, text: found.task }] : [];
  });
  return {
    orders: [...more, ...fresh],
    stopped: stopped.length,
    isLost:
      handoffs.length + followUps.length > 0 && !more.length && !fresh.length,
  };
}
