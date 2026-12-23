import "server-only";

// Dev reloads re-evaluate modules; what is running must outlive that.
const shared = globalThis as { mokuLive?: Map<string, unknown> };
shared.mokuLive ??= new Map();
const live = shared.mokuLive;

/** State that lives as long as the server. */
export function alive<T>(name: string, create: () => T): T {
  if (!live.has(name)) live.set(name, create());
  return live.get(name) as T;
}
