import "server-only";
import { Pool } from "pg";

// Dev reloads re-evaluate this module and must not open new connections.
const shared = globalThis as { mokuDb?: Pool };

/** Connects on the first query, so importing this needs no database. */
shared.mokuDb ??= new Pool({
  connectionString: process.env.DATABASE_URL,
  connectionTimeoutMillis: 5_000,
  // A script or the night engine may end while a connection is idle.
  allowExitOnIdle: true,
});
// The pool replaces a broken idle connection. Unhandled, it ends the process.
if (!shared.mokuDb.listenerCount("error")) {
  shared.mokuDb.on("error", (error) => console.error(error.message));
}

export const db = shared.mokuDb;
