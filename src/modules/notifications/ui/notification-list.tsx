import { AnimatePresence, motion } from "motion/react";
import { type KeyboardEvent, useRef } from "react";
import {
  ScrollFade,
  useScrollFade,
} from "@/components/foundations/scroll-fade/scroll-fade";
import { Skeleton } from "@/components/ui/skeleton";
import { Art } from "@/shared/ui/art";
import { Notice } from "@/shared/ui/notice";
import {
  useNotifications,
  useReadNotifications,
  useRemoveNotification,
} from "../client";
import type { Notification, NotificationFilter } from "../contract";
import { NotificationRow } from "./notification-row";

const slide = {
  type: "spring",
  stiffness: 520,
  damping: 42,
  mass: 0.7,
} as const;

export function NotificationList({
  filter,
  onOpen,
}: {
  filter: NotificationFilter;
  onOpen: () => void;
}) {
  const list = useNotifications(filter);
  const read = useReadNotifications();
  const remove = useRemoveNotification();
  const scroller = useRef<HTMLDivElement>(null);
  const fade = useScrollFade();

  if (list.isPending) return <Loading />;
  if (!list.data) {
    return (
      <Notice
        title="Can't load your notifications"
        description={list.error?.message}
        action={{ label: "Try again", onClick: () => list.refetch() }}
      />
    );
  }
  if (!list.data.length) {
    return (
      <Notice
        media={
          <Art src="/brand/crew-nap.svg" className="size-28 rounded-3xl" />
        }
        title={filter === "all" ? "All quiet" : "Nothing needs you"}
        description={
          filter === "all"
            ? "Replies, pull requests and night runs show up here."
            : "Moku carries on by itself. What it can't solve lands here."
        }
      />
    );
  }

  return (
    <div className="relative min-h-0 flex-1">
      {/* biome-ignore lint/a11y/noStaticElementInteractions: arrow keys move between the links inside */}
      <div
        ref={scroller}
        onScroll={fade.onScroll}
        onKeyDown={moveFocus}
        className="h-full overflow-y-auto overscroll-contain px-1.5 pb-1.5 [scrollbar-width:thin]"
      >
        {byDay(list.data).map(([day, items]) => (
          <section key={day} aria-label={day}>
            <h3 className="px-2.5 pt-2 pb-1 text-caption-1-medium text-text-secondary">
              {day}
            </h3>
            <ul>
              <AnimatePresence initial={false} mode="popLayout">
                {items.map((item) => (
                  <motion.li
                    key={item.key}
                    layout="position"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, transition: { duration: 0.1 } }}
                    transition={slide}
                  >
                    <NotificationRow
                      item={item}
                      onOpen={() => {
                        if (!item.isRead) read({ keys: [item.key] });
                        onOpen();
                      }}
                      onRemove={() => remove(item.key)}
                    />
                  </motion.li>
                ))}
              </AnimatePresence>
            </ul>
          </section>
        ))}
        {list.hasNextPage && (
          <motion.div
            // A new page gives a new element, which reports being seen again.
            key={list.data.length}
            viewport={{ root: scroller, margin: "400px" }}
            onViewportEnter={() => list.fetchNextPage()}
            className="p-2.5"
          >
            <Skeleton className="h-16 rounded-2xl" />
          </motion.div>
        )}
      </div>
      <ScrollFade progress={fade.progress} surfaceClassName="from-popover" />
    </div>
  );
}

function byDay(items: Notification[]) {
  const today = new Date().toDateString();
  const isToday = ({ at }: Notification) =>
    new Date(at).toDateString() === today;
  const days: [string, Notification[]][] = [
    ["Today", items.filter(isToday)],
    ["Earlier", items.filter((item) => !isToday(item))],
  ];
  return days.filter(([, found]) => found.length);
}

function moveFocus(event: KeyboardEvent<HTMLDivElement>) {
  const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
  if (!step) return;
  event.preventDefault();
  const rows = [
    ...event.currentTarget.querySelectorAll<HTMLElement>("[data-notification]"),
  ];
  const current = rows.findIndex((row) =>
    row.parentElement?.contains(document.activeElement),
  );
  rows[Math.max(0, Math.min(rows.length - 1, current + step))]?.focus();
}

const Loading = () => (
  <div aria-busy="true" className="flex flex-col gap-2 p-3">
    <Skeleton className="h-16 rounded-2xl" />
    <Skeleton className="h-16 rounded-2xl" />
    <Skeleton className="h-16 rounded-2xl" />
  </div>
);
