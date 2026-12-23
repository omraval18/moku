import "server-only";
import { agentAvatarSchema } from "@/modules/agents/contract";
import type { Notification } from "../contract";

export const columns =
  'user_id as "userId", key, kind, content, at, read_at as "readAt"';

export type Row = Pick<Notification, "key" | "kind"> & {
  userId: string;
  content: Pick<Notification, "title" | "body" | "place" | "href" | "agent">;
  at: Date;
  readAt: Date | null;
};

/** The character set may have changed since, and an unknown one cannot be drawn. */
const isDrawable = ({ agent }: Row["content"]) =>
  agentAvatarSchema.safeParse(agent?.avatar).success;

export const toNotification = (row: Row): Notification => ({
  ...row.content,
  agent: isDrawable(row.content) ? row.content.agent : null,
  key: row.key,
  kind: row.kind,
  at: row.at.toISOString(),
  isRead: row.readAt !== null,
});
