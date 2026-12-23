import "server-only";
import { subscribe } from "./hub";

const beatMs = 25_000;
/** The browser then connects again, which checks its login again. */
const lifetimeMs = 10 * 60_000;

// Dev reloads re-evaluate this module and must not listen for signals again.
const shared = globalThis as { mokuStreams?: Set<() => void> };

/** An open stream would keep a stopping server waiting until it is killed. */
function openStreams() {
  if (shared.mokuStreams) return shared.mokuStreams;
  const streams = new Set<() => void>();
  shared.mokuStreams = streams;
  const closeAll = () => {
    for (const close of streams) close();
  };
  process.once("SIGTERM", closeAll).once("SIGINT", closeAll);
  return streams;
}

/** Server-sent events, one `NotificationEvent` each. */
export function streamNotifications(userId: string): Response {
  const streams = openStreams();
  let leave = () => {};
  const events = new ReadableStream<string>({
    start(controller) {
      const unsubscribe = subscribe(userId, (event) =>
        controller.enqueue(`data: ${JSON.stringify(event)}\n\n`),
      );
      // Keeps proxies from closing a quiet connection.
      const beat = setInterval(() => controller.enqueue(":\n\n"), beatMs);
      const close = () => {
        leave();
        controller.close();
      };
      const end = setTimeout(close, lifetimeMs);
      streams.add(close);
      leave = () => {
        unsubscribe();
        streams.delete(close);
        clearInterval(beat);
        clearTimeout(end);
      };
      controller.enqueue("retry: 2000\n\n");
    },
    cancel: () => leave(),
  });
  return new Response(events.pipeThrough(new TextEncoderStream()), {
    headers: {
      "content-type": "text/event-stream",
      "cache-control": "no-cache, no-transform",
      "x-accel-buffering": "no",
    },
  });
}
