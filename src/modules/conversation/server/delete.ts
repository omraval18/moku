import "server-only";
import { removeWorkspace } from "@/modules/code/server";
import { replyKey } from "@/modules/notifications/contract";
import { withdraw } from "@/modules/notifications/server";
import { forgetScan } from "@/modules/sonar/server";
import { deleteTask } from "@/modules/tasks/server";
import { closing } from "./dispatch";
import { forgetMessages } from "./history";
import { rounds } from "./main-reply";
import { stopReply } from "./replies";
import { reports } from "./report";
import { readThreads, removeThreads, stopRuns } from "./threads";

/** Deletes a task together with its messages and threads. */
export async function deleteConversation(taskId: string): Promise<void> {
  closing.add(taskId);
  try {
    reports.delete(taskId);
    await stopReply(taskId);
    const threads = await readThreads(taskId);
    await Promise.all(threads.map(({ id }) => stopRuns(id)));
    await deleteTask(taskId);
    const ids = [taskId, ...threads.map(({ id }) => id)];
    await Promise.all(ids.map(forgetMessages));
    await removeThreads(taskId);
    rounds.delete(taskId);
    await Promise.all(ids.map((id) => withdraw(replyKey(id))));
    await removeWorkspace(taskId);
    await forgetScan(taskId);
  } finally {
    closing.delete(taskId);
  }
}
