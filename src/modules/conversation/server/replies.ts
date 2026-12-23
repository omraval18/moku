import "server-only";
import {
  JsonToSseTransformStream,
  UI_MESSAGE_STREAM_HEADERS,
  type UIMessageChunk,
} from "ai";
import { AppError } from "@/shared/server";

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

// Dev reloads re-evaluate this module; running replies must outlive that.
const shared = globalThis as { mokuReplies?: Map<string, Reply> };
shared.mokuReplies ??= new Map();
const replies = shared.mokuReplies;

/**
 * Runs one reply per task, whether or not a page still listens. Asking the
 * same question again joins the reply that is already running.
 */
export async function startReply(
  taskId: string,
  questionId: string,
  write: (signal: AbortSignal) => Promise<Stream>,
): Promise<Response> {
  for (let other = replies.get(taskId); other; other = replies.get(taskId)) {
    if (!other.stopping.signal.aborted) {
      if (other.questionId === questionId) return follow(other);
      throw new AppError("conflict", "The crew is still writing a reply");
    }
    await other.ended.promise;
  }
  const reply: Reply = {
    questionId,
    stopping: new AbortController(),
    chunks: [],
    grown: Promise.withResolvers(),
    ended: Promise.withResolvers(),
    isOver: false,
  };
  replies.set(taskId, reply);
  try {
    void record(taskId, reply, await write(reply.stopping.signal));
  } catch (error) {
    end(taskId, reply);
    throw error;
  }
  return follow(reply);
}

/** The running reply from its start, or nothing. */
export function joinReply(taskId: string): Response | undefined {
  const reply = replies.get(taskId);
  return reply && follow(reply);
}

export const isReplying = (taskId: string) => replies.has(taskId);

/** Stops the agents and waits until what they wrote is saved. */
export async function stopReply(taskId: string): Promise<void> {
  const reply = replies.get(taskId);
  reply?.stopping.abort();
  await reply?.ended.promise;
}

async function record(taskId: string, reply: Reply, stream: Stream) {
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
    end(taskId, reply);
  }
}

function grow(reply: Reply) {
  reply.grown.resolve();
  reply.grown = Promise.withResolvers();
}

function end(taskId: string, reply: Reply) {
  replies.delete(taskId);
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
