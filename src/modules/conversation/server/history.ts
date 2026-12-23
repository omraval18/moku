import "server-only";
import { getTask, recordActivity } from "@/modules/tasks/server";
import { AppError, jsonFile } from "@/shared/server";
import type { MokuMessage } from "../contract";
import { forgetSummary } from "./context";
import { toPreview } from "./preview";
import { isReplying } from "./replies";

/** The main conversation of a task has its id. A thread has its own. */
export type Conversation = { id: string; taskId: string };

const history = (id: string) => jsonFile<MokuMessage[]>(["messages", id], []);

export async function readMessages(id: string): Promise<MokuMessage[]> {
  const messages = await history(id).read();
  if (!isReplying(id)) return messages;
  // Whoever asks can join the running reply, which has more than its draft.
  // Drafts from before the last question are all there is of an older one.
  const asked = messages.findLastIndex(({ role }) => role === "user");
  return messages.filter(
    ({ metadata }, at) => at < asked || !metadata?.isDraft,
  );
}

export async function listMessages(taskId: string) {
  await getTask(taskId);
  return readMessages(taskId);
}

export const forgetMessages = (id: string) =>
  Promise.all([history(id).remove(), forgetSummary(id)]);

/**
 * Stores a user message once and returns the history up to it. Sending the
 * latest message again is a retry; an older one can no longer be answered.
 */
export async function saveUserMessage(
  conversation: Conversation,
  message: MokuMessage,
) {
  const messages = await history(conversation.id).update((current) => {
    const known = current.find(({ id }) => id === message.id);
    if (!known) return [...current, message];
    if (known !== current.findLast(({ role }) => role === "user")) {
      throw new AppError("conflict", "This message was already answered");
    }
    return current;
  });
  await touchTask(conversation, message, false);
  return messages.slice(0, indexOfId(messages, message.id) + 1);
}

/** Stores a reply next to its question, replacing the one a retry supersedes. */
export async function saveReply(
  conversation: Conversation,
  questionId: string | undefined,
  reply: MokuMessage,
  unread: boolean,
) {
  await putReply(conversation.id, questionId, reply);
  await touchTask(conversation, reply, unread);
}

/** What there is of a reply, in case Moku itself stops before its end. */
export const saveDraft = (
  { id }: Conversation,
  questionId: string | undefined,
  { metadata, ...reply }: MokuMessage,
) =>
  putReply(id, questionId, {
    ...reply,
    metadata: metadata && { ...metadata, isDraft: true },
  });

/** A reply nobody asked for has no question and goes to the end. */
const putReply = (
  id: string,
  questionId: string | undefined,
  reply: MokuMessage,
) =>
  history(id).update((current) => {
    const own = indexOfId(current, reply.id);
    if (own >= 0) return current.with(own, reply);
    if (!questionId) return [...current, reply];
    const at = indexOfId(current, questionId) + 1;
    const superseded = current[at]?.role === "assistant" ? 1 : 0;
    return current.toSpliced(at, superseded, reply);
  });

/** The inbox shows the main conversation only. */
async function touchTask(
  { id, taskId }: Conversation,
  message: MokuMessage,
  unread: boolean,
) {
  if (id !== taskId) return;
  try {
    await recordActivity(taskId, { preview: toPreview(message), unread });
  } catch (error) {
    // The task was deleted meanwhile, so the write above left an orphan file.
    if (error instanceof AppError && error.code === "not_found") {
      await history(id).remove();
    }
    throw error;
  }
}

const indexOfId = (messages: MokuMessage[], id: string) =>
  messages.findIndex((message) => message.id === id);
