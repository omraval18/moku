import "server-only";
import { Client } from "pg";
import { db } from "@/shared/server";
import type { NotificationEvent } from "../contract";
import { newsChannel } from "./channel";
import { countUnread } from "./inbox";
import { columns, type Row, toNotification } from "./row";

type Listener = (event: NotificationEvent) => void;
type Hub = { listeners: Map<string, Set<Listener>>; client: Client | null };

// Dev reloads re-evaluate this module; open streams must outlive that.
const shared = globalThis as { mokuHub?: Hub };
shared.mokuHub ??= { listeners: new Map(), client: null };
const hub = shared.mokuHub;

/** Hears of news for this person from every process, until the result is called. */
export function subscribe(userId: string, listener: Listener) {
  const own = hub.listeners.get(userId) ?? new Set();
  hub.listeners.set(userId, own.add(listener));
  void connect();
  return () => {
    own.delete(listener);
    if (!own.size && hub.listeners.get(userId) === own) {
      hub.listeners.delete(userId);
    }
  };
}

function tell(userId: string, event: NotificationEvent) {
  for (const listener of hub.listeners.get(userId) ?? []) listener(event);
}

/** One connection listens for all streams of this process. */
async function connect() {
  if (hub.client) return;
  const client = new Client({
    connectionString: process.env.DATABASE_URL,
    keepAlive: true,
  });
  hub.client = client;
  const reconnect = () => {
    if (hub.client !== client) return;
    hub.client = null;
    client.end().catch(() => {});
    setTimeout(() => void connect(), 2_000);
  };
  client.on("error", reconnect);
  client.on("end", reconnect);
  client.on("notification", ({ payload }) => {
    deliver(JSON.parse(payload ?? "{}")).catch((error) =>
      console.error("Could not deliver:", error.message),
    );
  });
  try {
    await client.connect();
    await client.query(`listen ${newsChannel}`);
    // Whatever was sent before this moment went unheard.
    for (const userId of hub.listeners.keys())
      tell(userId, { type: "changed" });
  } catch {
    reconnect();
  }
}

async function deliver({ key, userId }: { key?: string; userId?: string }) {
  if (userId) tell(userId, { type: "changed" });
  const online = [...hub.listeners.keys()];
  if (!key || !online.length) return;
  const [{ rows }, unread] = await Promise.all([
    db.query<Row>(
      `select ${columns} from notification
       where key = $1 and user_id = any($2)`,
      [key, online],
    ),
    countUnread(online),
  ]);
  for (const row of rows) {
    const item = toNotification(row);
    tell(row.userId, { type: "news", item, unread: unread(row.userId) });
  }
}
