import { getMigrations } from "better-auth/db/migration";
import { auth } from "@/modules/auth/server";
import { createNotificationTable } from "@/modules/notifications/server";

const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(
  auth.options,
);
await runMigrations();
await createNotificationTable();
const tables = [...toBeCreated, ...toBeAdded].map(({ table }) => table);
console.log(
  tables.length ? `Updated: ${tables.join(", ")}` : "Accounts are up to date",
);
process.exit();
