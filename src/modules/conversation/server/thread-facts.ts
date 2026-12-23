import "server-only";
import { readThreads, reportOf } from "./threads";

/** The newest threads of a task, as every agent reads them. */
export async function threadFacts(taskId: string) {
  const threads = (await readThreads(taskId)).slice(-10);
  return Promise.all(
    threads.map(async ({ id, number, agent, task, state, thought }) => ({
      thread: number,
      agent: agent.name,
      task: task.slice(0, 300),
      state,
      doingNow: thought,
      report: (await reportOf(id)).slice(0, 600) || undefined,
    })),
  );
}
