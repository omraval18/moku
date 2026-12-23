import "server-only";
import {
  JsonToSseTransformStream,
  UI_MESSAGE_STREAM_HEADERS,
  type UIMessageChunk,
} from "ai";
import { AppError } from "@/shared/server";
import { alive } from "./live";

type Reply = {
  questionId: string;
  stopping: AbortController;
  /** Everything sent so far, so a page that comes back gets it all. */
  chunks: string[];
  grown: PromiseWithResolvers<void>;
  ended: PromiseWithResolvers<void>;
  isOver: boolean;
};
type Stream = ReadableStream<UIMessageChunk>;

const replies = alive("replies", () => new Map<string, Reply>());

/**
 * Runs one reply per conversation (a task or a thread), whether or not a page
 * still listens. Asking the same question again joins the running reply.
 */
export async function startReply(
  id: string,
  questionId: string,
  write: (signal: AbortSignal) => Promise<Stream>,
): Promise<Response> {
  for (let other = replies.get(id); other; other = replies.get(id)) {
    if (!other.stopping.signal.aborted) {
      if (other.questionId === questionId) return follow(other);
      throw new AppError("conflict", "The crew is still writing a reply");
    }
    await other.ended.promise;
  }
  if (server.isStopping) {
    throw new AppError("internal", "Moku is restarting. Try again.");
  }
  const reply: Reply = {
    questionId,
    stopping: new AbortController(),
    chunks: [],
    grown: Promise.withResolvers(),
    ended: Promise.withResolvers(),
    isOver: false,
  };
  replies.set(id, reply);
  try {
    void record(id, reply, await write(reply.stopping.signal));
  } catch (error) {
    end(id, reply);
    throw error;
  }
  return follow(reply);
}

/** The running reply from its start, or nothing. */
export function joinReply(id: string): Response | undefined {
  const reply = replies.get(id);
  return reply && follow(reply);
}

export const isReplying = (id: string) => replies.has(id);

/** The message the running reply answers. */
export const questionOf = (id: string) => replies.get(id)?.questionId;

/** Resolves when the running reply has ended. Nothing when there is none. */
export const endOf = (id: string) => replies.get(id)?.ended.promise;

/** A report of the main agent gives way to a message from the user. */
export function preemptReport(id: string) {
  const reply = replies.get(id);
  if (reply?.questionId.startsWith(reportMark)) reply.stopping.abort(preempted);
}

export const reportMark = "report-";
export const preempted = "preempted";

const server = alive("server", () => ({ isStopping: false }));

/** For the end of the server: stops every reply and takes no new one. */
export function stopReplies() {
  server.isStopping = true;
  for (const { stopping } of replies.values()) stopping.abort();
}

/** Stops the agents and waits until what they wrote is saved. */
export async function stopReply(id: string): Promise<void> {
  const reply = replies.get(id);
  reply?.stopping.abort();
  await reply?.ended.promise;
}

async function record(id: string, reply: Reply, stream: Stream) {
  try {
    const events = stream
      .pipeThrough(new JsonToSseTransformStream())
      .getReader();
    for (;;) {
      const { done, value } = await events.read();
      if (done) break;
      reply.chunks.push(value);
      grow(reply);
    }
  } catch (error) {
    console.error(error);
  } finally {
    end(id, reply);
  }
}

function grow(reply: Reply) {
  reply.grown.resolve();
  reply.grown = Promise.withResolvers();
}

function end(id: string, reply: Reply) {
  replies.delete(id);
  reply.isOver = true;
  grow(reply);
  reply.ended.resolve();
}

function follow(reply: Reply): Response {
  let next = 0;
  const events = new ReadableStream<string>({
    async pull(controller) {
      while (next === reply.chunks.length && !reply.isOver) {
        await reply.grown.promise;
      }
      if (next < reply.chunks.length) controller.enqueue(reply.chunks[next++]);
      else controller.close();
    },
  });
  return new Response(events.pipeThrough(new TextEncoderStream()), {
    headers: UI_MESSAGE_STREAM_HEADERS,
  });
}
