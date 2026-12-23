import "server-only";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { idSchema, newId } from "./ids";

// Dev reloads re-evaluate this module; the queues must outlive that.
const shared = globalThis as {
  mokuWriteQueues?: Map<string, Promise<unknown>>;
};
shared.mokuWriteQueues ??= new Map();
const queues = shared.mokuWriteQueues;

/** Runs `job` after every earlier job for the same file has finished. */
function enqueue<T>(file: string, job: () => Promise<T>): Promise<T> {
  const result = (queues.get(file) ?? Promise.resolve()).then(job);
  const settled = result
    .catch(() => {})
    .then(() => {
      if (queues.get(file) === settled) queues.delete(file);
    });
  queues.set(file, settled);
  return result;
}

function resolveFile(segments: string[]) {
  const root = process.env.MOKU_DATA_DIR || ".data";
  const safe = segments.map((segment) => idSchema.parse(segment));
  return `${path.resolve(/* turbopackIgnore: true */ root, ...safe)}.json`;
}

/** A JSON document in the data folder. A missing file reads as `empty`. */
export function jsonFile<T>(segments: string[], empty: T) {
  const file = resolveFile(segments);

  async function read(): Promise<T> {
    try {
      return JSON.parse(await readFile(file, "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return empty;
      throw error;
    }
  }

  async function write(value: T) {
    const temp = `${file}.${newId()}.tmp`;
    await mkdir(path.dirname(file), { recursive: true });
    try {
      // Only for the account Moku runs as: some files hold logins.
      await writeFile(temp, JSON.stringify(value, null, 2), { mode: 0o600 });
      await rename(temp, file);
    } catch (error) {
      await rm(temp, { force: true });
      throw error;
    }
  }

  return {
    read,
    /** Read, change, write as one step. If `change` throws, nothing is written. */
    update: (change: (current: T) => T) =>
      enqueue(file, async () => {
        const next = change(await read());
        await write(next);
        return next;
      }),
    remove: () => enqueue(file, () => rm(file, { force: true })),
  };
}
