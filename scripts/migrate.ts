import { getMigrations } from "better-auth/db/migration";
import { auth } from "@/modules/auth/server";

const { toBeCreated, toBeAdded, runMigrations } = await getMigrations(
  auth.options,
);
await runMigrations();
const tables = [...toBeCreated, ...toBeAdded].map(({ table }) => table);
console.log(
  tables.length ? `Updated: ${tables.join(", ")}` : "Already up to date",
);
process.exit();
