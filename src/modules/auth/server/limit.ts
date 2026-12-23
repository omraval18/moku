import "server-only";
import { AppError } from "@/shared/server";

const windowMs = 10 * 60_000;
const maxTries = 10;

type Tries = { count: number; until: number };
// Dev reloads re-evaluate this module; the counts must outlive that.
const shared = globalThis as { mokuTries?: Map<string, Tries> };
shared.mokuTries ??= new Map();
const tries = shared.mokuTries;

/** Counts a try before it runs, so many at once cannot slip through. */
export function countTry(key: string) {
  const now = Date.now();
  for (const [other, { until }] of tries) if (until < now) tries.delete(other);
  const entry = tries.get(key) ?? { count: 0, until: now + windowMs };
  if (entry.count >= maxTries) {
    throw new AppError(
      "rate_limited",
      "Too many tries. Wait 10 minutes and try again.",
    );
  }
  tries.set(key, { ...entry, count: entry.count + 1 });
}

export const forgetTries = (key: string) => tries.delete(key);
