"use client";

import { useQueryClient } from "@tanstack/react-query";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef } from "react";
import { toast } from "sonner";
import {
  addNews,
  createDesktopAlerts,
  isUrgent,
  listen,
  notificationsKey,
  useNotifications,
  useReadNotifications,
  useRemoveNotification,
} from "../client";
import type { Notification, NotificationEvent } from "../contract";
import { isExternal, lookOf } from "./kinds";
import { NotificationMedia } from "./notification-media";

const none: Notification[] = [];
const isVisible = () => document.visibilityState === "visible";
/** With the query, which tells a thread from its conversation. */
const here = () => window.location.pathname + window.location.search;

/** Receives the news for the whole app. Mount it once. */
export function NotificationListener() {
  const queryClient = useQueryClient();
  const router = useRouter();
  const pathname = usePathname();
  const { data: items = none } = useNotifications("all");
  const read = useReadNotifications();
  const remove = useRemoveNotification();
  const desktop = useRef<ReturnType<typeof createDesktopAlerts>>(null);

  const open = useEffectEvent((item: Notification) => {
    toast.dismiss(item.key);
    read({ keys: [item.key] });
    if (isExternal(item)) window.open(item.href, "_blank", "noreferrer");
    else router.push(item.href);
  });

  const onEvent = useEffectEvent((event: NotificationEvent) => {
    if (event.type === "changed") {
      queryClient.invalidateQueries({ queryKey: notificationsKey });
      return;
    }
    const { item, unread } = event;
    addNews(queryClient, item, unread);
    if (!isVisible()) return desktop.current?.offer(item);
    desktop.current?.shown(item);
    // They watched it happen, so it is not news.
    if (item.href === here()) return remove(item.key);
    if (document.querySelector("[data-notifications-panel]")) return;
    toast(item.title, {
      id: item.key,
      description: item.body,
      icon: <NotificationMedia item={item} />,
      duration: isUrgent(item) ? 12_000 : 6_000,
      action: { label: lookOf(item).action, onClick: () => open(item) },
      classNames: { icon: "size-9! me-2!", description: "line-clamp-2" },
    });
  });

  useEffect(() => {
    desktop.current = createDesktopAlerts((item) => open(item));
    const stop = listen((event) => onEvent(event));
    return () => {
      stop();
      desktop.current?.close();
    };
  }, []);

  // Opening the page itself, from the inbox or a link, also counts as reading.
  const readHere = useEffectEvent(() => {
    const seen = items.filter(({ href, isRead }) => href === here() && !isRead);
    if (!seen.length || !isVisible()) return;
    for (const { key } of seen) toast.dismiss(key);
    read({ keys: seen.map(({ key }) => key) });
  });
  // biome-ignore lint/correctness/useExhaustiveDependencies: runs when either changes
  useEffect(readHere, [pathname, items]);
  useEffect(() => {
    const listener = () => readHere();
    document.addEventListener("visibilitychange", listener);
    return () => document.removeEventListener("visibilitychange", listener);
  }, []);

  return null;
}
