import "server-only";
import { createUIMessageStream } from "ai";
import type { AgentTag } from "@/modules/agents/contract";
import { AppError, newId } from "@/shared/server";
import type { MokuMessage } from "../contract";
import { type Conversation, saveDraft, saveReply } from "./history";
import { textOf } from "./preview";
import { preempted } from "./replies";
import { finished, type Scribe, scribeFor } from "./scribe";

export type Ended = {
  reply: MokuMessage;
  hasWork: boolean;
  isStopped: boolean;
  /** Dropped for a message of the user, to be written again. */
  isPreempted: boolean;
  failure?: string;
};

type Job = {
  conversation: Conversation;
  /** The message it answers. A report answers none. */
  questionId?: string;
  agent?: AgentTag;
  signal: AbortSignal;
  work: (scribe: Scribe) => Promise<void>;
  onEnd: (ended: Ended) => unknown;
};

/** A long run must not be lost when Moku restarts. */
const draftMs = 5_000;

/** Streams one reply, saves drafts of it and stores it when it ends. */
export function replyStream({
  conversation,
  questionId,
  agent,
  signal,
  work,
  onEnd,
}: Job) {
  let failure: string | undefined;
  let drafts: NodeJS.Timeout | undefined;
  const messageId = newId();
  const messageMetadata = { createdAt: new Date().toISOString(), agent };

  return createUIMessageStream<MokuMessage>({
    execute: async ({ writer }) => {
      writer.write({ type: "start", messageId, messageMetadata });
      const scribe = scribeFor(writer);
      drafts = setInterval(() => {
        const parts = scribe.news();
        if (!parts) return;
        const draft: MokuMessage = {
          id: messageId,
          role: "assistant",
          metadata: messageMetadata,
          parts,
        };
        saveDraft(conversation, questionId, finished(draft)).catch(
          console.error,
        );
      }, draftMs);
      await work(scribe);
      scribe.end();
      writer.write({ type: "finish" });
    },
    onError(error) {
      console.error(error);
      failure =
        error instanceof AppError
          ? error.message
          : "Moku could not get an answer from the model. Try again.";
      return failure;
    },
    onEnd: async ({ responseMessage }) => {
      clearInterval(drafts);
      const reply = finished(responseMessage);
      const isStopped = signal.aborted;
      const isPreempted = signal.reason === preempted;
      const hasWork =
        Boolean(textOf(reply).trim()) ||
        reply.parts.some(
          ({ type }) => type === "data-step" || type === "data-thread",
        );
      try {
        // Whoever stopped the reply was looking at it, so it is not unread.
        if (hasWork && !isPreempted) {
          await saveReply(conversation, questionId, reply, !isStopped);
        }
      } finally {
        await onEnd({ reply, hasWork, isStopped, isPreempted, failure });
      }
    },
  });
}
