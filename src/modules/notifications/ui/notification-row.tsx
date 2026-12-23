import { ArrowUpRightIcon, ChevronRightIcon, XIcon } from "lucide-react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { RelativeTime } from "@/shared/ui/relative-time";
import { cx } from "@/utils/cx";
import type { Notification } from "../contract";
import { isExternal, lookOf } from "./kinds";
import { NotificationMedia } from "./notification-media";

type Props = {
  item: Notification;
  onOpen: () => void;
  onRemove: () => void;
};

/** The whole row is one link to where something can be done about it. */
export function NotificationRow({ item, onOpen, onRemove }: Props) {
  const leaves = isExternal(item);
  const Arrow = leaves ? ArrowUpRightIcon : ChevronRightIcon;
  return (
    <div className="group/row relative">
      <Link
        href={item.href}
        data-notification
        {...(leaves && { target: "_blank", rel: "noreferrer" })}
        onClick={onOpen}
        className="flex gap-3 rounded-2xl p-2.5 outline-none transition-colors duration-100 hover:bg-background-tertiary-default focus-visible:ring-2 focus-visible:ring-border-focus-ring focus-visible:ring-inset active:bg-background-tertiary-hover"
      >
        <NotificationMedia item={item} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-center gap-2 pe-7">
            <span
              className={cx(
                "truncate",
                item.isRead
                  ? "text-body-medium text-text-secondary"
                  : "text-body-semibold text-text-primary",
              )}
            >
              {item.title}
            </span>
            {!item.isRead && (
              <span className="size-2 shrink-0 rounded-full bg-accent-500">
                <span className="sr-only">Unread</span>
              </span>
            )}
          </span>
          <span
            className={cx(
              "line-clamp-2 text-body-2-regular [overflow-wrap:anywhere]",
              item.isRead ? "text-text-secondary" : "text-text-primary",
            )}
          >
            {item.body}
          </span>
          <span className="mt-1 flex items-center gap-3 text-body-2-regular text-text-secondary">
            <span className="flex min-w-0 flex-1 gap-1">
              <span className="truncate">{item.place}</span>
              <span className="shrink-0">
                · <RelativeTime iso={item.at} />
              </span>
            </span>
            <span className="flex shrink-0 items-center gap-0.5 text-body-2-medium text-text-primary">
              {lookOf(item).action}
              <Arrow
                aria-hidden="true"
                className="size-3.5 transition-transform duration-150 group-hover/row:translate-x-0.5"
              />
            </span>
          </span>
        </span>
      </Link>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label={`Remove “${item.title}”`}
        onClick={onRemove}
        className="absolute end-1.5 top-1.5 opacity-0 focus-visible:opacity-100 group-focus-within/row:opacity-100 group-hover/row:opacity-100 pointer-coarse:opacity-100"
      >
        <XIcon />
      </Button>
    </div>
  );
}
