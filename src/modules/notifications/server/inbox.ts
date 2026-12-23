import "server-only";
import { db } from "@/shared/server";
import {
  type ListNotifications,
  type NotificationPage,
  type ReadNotifications,
  type Unread,
  urgentKinds,
} from "../contract";
import { newsChannel } from "./channel";
import { columns, type Row, toNotification } from "./row";

const pageSize = 30;

/** Newest first. The cursor is the place of the last item, so pages stay fast and never shift. */
export async function listNotifications(
  userId: string,
  { filter, cursor }: ListNotifications,
): Promise<NotificationPage> {
  const split = cursor?.indexOf("_") ?? 0;
  const [{ rows }, unread] = await Promise.all([
    db.query<Row>(
      `select ${columns} from notification
       where user_id = $1
         and ($2::text[] is null or kind = any($2))
         and ($3::timestamptz is null or (at, key) < ($3, $4))
       order by at desc, key desc limit $5`,
      [
        userId,
        filter === "urgent" ? urgentKinds : null,
        cursor?.slice(0, split) ?? null,
        cursor?.slice(split + 1) ?? null,
        pageSize + 1,
      ],
    ),
    countUnread([userId]),
  ]);
  const items = rows.slice(0, pageSize).map(toNotification);
  const last = items.at(-1);
  return {
    items,
    next: rows.length > pageSize && last ? `${last.at}_${last.key}` : null,
    unread: unread(userId),
  };
}

export async function countUnread(userIds: string[]) {
  const { rows } = await db.query<Unread & { userId: string }>(
    `select user_id as "userId", count(*)::int as total,
       (count(*) filter (where kind = any($2)))::int as urgent
     from notification where user_id = any($1) and read_at is null
     group by user_id`,
    [userIds, urgentKinds],
  );
  const byUser = new Map(rows.map(({ userId, ...count }) => [userId, count]));
  return (userId: string) => byUser.get(userId) ?? { total: 0, urgent: 0 };
}

export function readNotifications(userId: string, which: ReadNotifications) {
  const [test, value] =
    "keys" in which ? ["key = any($2)", which.keys] : ["at <= $2", which.until];
  return change(
    userId,
    `update notification set read_at = now()
     where user_id = $1 and read_at is null and ${test}`,
    value,
  );
}

export const removeNotifications = (userId: string, keys: string[]) =>
  change(
    userId,
    "delete from notification where user_id = $1 and key = any($2)",
    keys,
  );

/** Also tells the person's other devices. */
async function change(userId: string, sql: string, value: string | string[]) {
  const { rowCount } = await db.query(sql, [userId, value]);
  if (!rowCount) return;
  await db.query("select pg_notify($1, $2)", [
    newsChannel,
    JSON.stringify({ userId }),
  ]);
}
