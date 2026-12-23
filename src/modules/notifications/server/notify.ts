import "server-only";
import { db } from "@/shared/server";
import type { Notification } from "../contract";
import { newsChannel } from "./channel";

export type News = Omit<Notification, "at" | "isRead">;

const day = 86_400_000;
let sweptAt = 0;

/**
 * Tells one person or everyone, from any process that knows the database. It
 * never throws: the work it reports on matters more than the report.
 */
export async function notify(to: { userId: string } | "everyone", news: News) {
  if (!process.env.DATABASE_URL) return;
  const { key, kind, ...content } = news;
  content.body = content.body.replace(/\s+/g, " ").trim().slice(0, 240);
  try {
    await db.query(
      `with saved as (
         insert into notification (user_id, key, kind, content, at)
         select id, $2, $3, $4, now() from "user"
         where $1::text is null or id = $1
         on conflict (user_id, key) do update set
           kind = excluded.kind, content = excluded.content,
           at = excluded.at, read_at = null
         returning 1
       )
       select pg_notify($5, $6) from (select from saved limit 1) as any_saved`,
      [
        to === "everyone" ? null : to.userId,
        key,
        kind,
        content,
        newsChannel,
        JSON.stringify({ key }),
      ],
    );
    if (Date.now() - sweptAt < day) return;
    sweptAt = Date.now();
    await db.query(
      "delete from notification where at < now() - interval '60 days'",
    );
  } catch (error) {
    console.error("Could not notify:", (error as Error).message);
  }
}

/** Its subject is gone, so there is nothing left to open. */
export async function withdraw(key: string) {
  if (!process.env.DATABASE_URL) return;
  try {
    await db.query(
      `with gone as (
         delete from notification where key = $1 returning user_id
       )
       select pg_notify($2, json_build_object('userId', user_id)::text)
       from gone`,
      [key, newsChannel],
    );
  } catch (error) {
    console.error("Could not withdraw:", (error as Error).message);
  }
}
