import "server-only";
import { db } from "@/shared/server";

/** Run by `pnpm db:migrate`, after Better Auth has made the `user` table. */
export async function createNotificationTable() {
  await db.query(`
    create table if not exists notification (
      user_id text not null references "user" (id) on delete cascade,
      key text not null,
      kind text not null,
      content jsonb not null,
      at timestamptz(3) not null,
      read_at timestamptz(3),
      primary key (user_id, key)
    );
    create index if not exists notification_newest
      on notification (user_id, at desc, key desc);
    create index if not exists notification_unread
      on notification (user_id, kind) where read_at is null;
    create index if not exists notification_at on notification (at);
  `);
}
