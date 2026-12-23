import { API_BASE } from "@/shared/api/contract";
import type { NotificationEvent } from "../contract";

const name = "moku-notifications";
const retryMs = 10_000;

/**
 * Calls back for every event until the result is called. One tab holds the
 * connection and passes events on, because a browser allows few of them per
 * site. When that tab closes, the next one takes over.
 */
export function listen(onEvent: (event: NotificationEvent) => void) {
  const tabs = new BroadcastChannel(name);
  const closing = new AbortController();
  const { signal } = closing;
  const tell = (event: NotificationEvent) => {
    onEvent(event);
    tabs.postMessage(event);
  };

  const hold = () =>
    new Promise<void>((resolve) => {
      if (signal.aborted) return resolve();
      let source: EventSource;
      let timer: number | undefined;
      const open = () => {
        source = new EventSource(`${API_BASE}/notifications/stream`);
        // Loads what was missed, and leaves for the login page if that ended.
        source.onopen = () => tell({ type: "changed" });
        source.onmessage = ({ data }) => tell(JSON.parse(data));
        source.onerror = () => {
          // The browser tries again by itself, unless the server refused.
          if (source.readyState !== EventSource.CLOSED) return;
          tell({ type: "changed" });
          timer = window.setTimeout(open, retryMs);
        };
      };
      open();
      signal.addEventListener("abort", () => {
        window.clearTimeout(timer);
        source.close();
        resolve();
      });
    });

  tabs.onmessage = ({ data }) => onEvent(data);
  // Without HTTPS a browser has no locks, so there every tab connects.
  if (navigator.locks) {
    navigator.locks.request(name, { signal }, hold).catch(() => {});
  } else void hold();

  return () => {
    closing.abort();
    tabs.close();
  };
}
