import { z } from "zod";
import type { AgentTag } from "@/modules/agents/contract";

export const notificationKinds = [
  "reply",
  "reply_failed",
  "job_ready",
  "job_needs_you",
  "night_ended",
  "night_stopped",
] as const;
export type NotificationKind = (typeof notificationKinds)[number];

/** Nothing goes on until a person looks at these. */
export const urgentKinds: NotificationKind[] = [
  "reply_failed",
  "job_needs_you",
  "night_stopped",
];

export type Notification = {
  /** What it is about. News about the same thing replaces the older news. */
  key: string;
  kind: NotificationKind;
  /** What happened. */
  title: string;
  /** One line of plain text. */
  body: string;
  /** The project, and the task when there is one. */
  place: string;
  /** Where to act: a path in Moku or an address on GitHub. */
  href: string;
  /** Only when an agent did it. */
  agent: AgentTag | null;
  at: string;
  isRead: boolean;
};

export type Unread = { total: number; urgent: number };

export type NotificationPage = {
  items: Notification[];
  /** Pass it as `cursor` for older ones. */
  next: string | null;
  unread: Unread;
};

export const notificationFilters = ["all", "urgent"] as const;
export type NotificationFilter = (typeof notificationFilters)[number];

export const listNotificationsSchema = z.object({
  filter: z.enum(notificationFilters).default("all"),
  cursor: z
    .string()
    .regex(/^[\d-]+T[\d:.]+Z_./)
    .optional(),
});

const keys = z.array(z.string().min(1).max(300)).min(1).max(100);

/** These ones, or everything up to a moment. */
export const readNotificationsSchema = z.union([
  z.object({ keys }),
  z.object({ until: z.iso.datetime() }),
]);
export const removeNotificationsSchema = z.object({ keys });

export type ListNotifications = z.infer<typeof listNotificationsSchema>;
export type ReadNotifications = z.infer<typeof readNotificationsSchema>;

/** One message of the live stream. `changed` asks the page to load again. */
export type NotificationEvent =
  | { type: "news"; item: Notification; unread: Unread }
  | { type: "changed" };

/** A task's conversation, or one of its threads. */
export const replyKey = (id: string) => `reply:${id}`;
