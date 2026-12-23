import "server-only";
import { removeWorkspace } from "@/modules/code/server";
import { replyKey } from "@/modules/notifications/contract";
import { withdraw } from "@/modules/notifications/server";
import { deleteTask, getTask, recordActivity } from "@/modules/tasks/server";
import { AppError, jsonFile } from "@/shared/server";
import type { MokuMessage } from "../contract";
import { forgetSummary } from "./context";
import { toPreview } from "./preview";
import { isReplying, stopReply } from "./replies";

const history = (taskId: string) =>
  jsonFile<MokuMessage[]>(["messages", taskId], []);

export async function listMessages(taskId: string): Promise<MokuMessage[]> {
  await getTask(taskId);
  const messages = await history(taskId).read();
  // Whoever asks can join the running reply, which has more than its draft.
  return isReplying(taskId)
    ? messages.filter(({ metadata }) => !metadata?.isDraft)
    : messages;
}

/** Deletes a task together with its messages. */
export async function deleteConversation(taskId: string): Promise<void> {
  await stopReply(taskId);
  await deleteTask(taskId);
  await Promise.all([history(taskId).remove(), forgetSummary(taskId)]);
  await withdraw(replyKey(taskId));
  await removeWorkspace(taskId);
}

/**
 * Stores a user message once and returns the history up to it. Sending the
 * latest message again is a retry; an older one can no longer be answered.
 */
export async function saveUserMessage(taskId: string, message: MokuMessage) {
  const messages = await history(taskId).update((current) => {
    const known = current.find(({ id }) => id === message.id);
    if (!known) return [...current, message];
    if (known !== current.findLast(({ role }) => role === "user")) {
      throw new AppError("conflict", "This message was already answered");
    }
    return current;
  });
  await touchTask(taskId, message, false);
  return messages.slice(0, indexOfId(messages, message.id) + 1);
}

/** Stores a reply next to its question, replacing the one a retry supersedes. */
export async function saveReply(
  taskId: string,
  questionId: string,
  reply: MokuMessage,
  unread: boolean,
) {
  await putReply(taskId, questionId, reply);
  await touchTask(taskId, reply, unread);
}

/** What there is of a reply, in case Moku itself stops before its end. */
export const saveDraft = (
  taskId: string,
  questionId: string,
  { metadata, ...reply }: MokuMessage,
) =>
  putReply(taskId, questionId, {
    ...reply,
    metadata: metadata && { ...metadata, isDraft: true },
  });

const putReply = (taskId: string, questionId: string, reply: MokuMessage) =>
  history(taskId).update((current) => {
    const at = indexOfId(current, questionId) + 1;
    const superseded = current[at]?.role === "assistant" ? 1 : 0;
    return current.toSpliced(at, superseded, reply);
  });

async function touchTask(
  taskId: string,
  message: MokuMessage,
  unread: boolean,
) {
  try {
    await recordActivity(taskId, { preview: toPreview(message), unread });
  } catch (error) {
    // The task was deleted meanwhile, so the write above left an orphan file.
    if (error instanceof AppError && error.code === "not_found") {
      await history(taskId).remove();
    }
    throw error;
  }
}

const indexOfId = (messages: MokuMessage[], id: string) =>
  messages.findIndex((message) => message.id === id);
