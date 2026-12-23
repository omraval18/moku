import { useSyncExternalStore } from "react";
import type { Notification as News } from "../contract";

const storageKey = "moku-desktop-alerts";
const changed = "moku-desktop-alerts-changed";
/** How long a tab in the background waits for a visible one to show it. */
const graceMs = 600;

export type DesktopAlerts = "unsupported" | "blocked" | "off" | "on";

function read(): DesktopAlerts {
  if (!("Notification" in window)) return "unsupported";
  if (Notification.permission === "denied") return "blocked";
  const isOn = localStorage.getItem(storageKey) === "on";
  return isOn && Notification.permission === "granted" ? "on" : "off";
}

export const useDesktopAlerts = () =>
  useSyncExternalStore(
    (notify) => {
      window.addEventListener(changed, notify);
      return () => window.removeEventListener(changed, notify);
    },
    read,
    () => "unsupported" as const,
  );

/** Must follow a click, or the browser will not ask. */
export async function setDesktopAlerts(isOn: boolean) {
  const isAllowed =
    isOn && (await Notification.requestPermission()) === "granted";
  localStorage.setItem(storageKey, isAllowed ? "on" : "off");
  window.dispatchEvent(new Event(changed));
}

/** Shows news outside the browser, but only when no tab of Moku is visible. */
export function createDesktopAlerts(onOpen: (item: News) => void) {
  const tabs = new BroadcastChannel("moku-shown");
  const waiting = new Map<string, number>();
  tabs.onmessage = ({ data: key }) => window.clearTimeout(waiting.get(key));

  const show = (item: News) => {
    try {
      const alert = new Notification(item.title, {
        body: item.body,
        // Tabs that show the same news replace each other's alert.
        tag: item.key,
        icon: "/icon.svg",
      });
      alert.onclick = () => {
        window.focus();
        onOpen(item);
        alert.close();
      };
    } catch {
      // Chrome on Android has the API but refuses this way to use it.
    }
  };

  return {
    /** A visible tab showed it, so the others need not. */
    shown: (item: News) => tabs.postMessage(item.key),
    offer(item: News) {
      if (read() !== "on") return;
      window.clearTimeout(waiting.get(item.key));
      waiting.set(item.key, window.setTimeout(show, graceMs, item));
    },
    close() {
      for (const timer of waiting.values()) window.clearTimeout(timer);
      tabs.close();
    },
  };
}
