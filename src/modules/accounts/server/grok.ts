import "server-only";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { plainEnv } from "./env";
import { runWith } from "./run";

/** Moku's own sign-in to Grok Build, apart from the user's `~/.grok`. */
export const grokHome = () =>
  path.resolve(
    /* turbopackIgnore: true */ process.env.MOKU_GROK_HOME || ".data/grok",
  );

/**
 * Only the folder an agent stands in, system files and temp files. The built-in
 * "strict" also blocks sockets, and then refuses to start next to Docker
 * Desktop. No agent here can open one.
 */
export const grokSandbox = "moku";
const profile = `[profiles.${grokSandbox}]
extends = "strict"
restrict_network = false
`;

/** With a HOME of its own it finds no hooks, servers or rules of the user. */
export const grokEnv = (): NodeJS.ProcessEnv => ({
  ...plainEnv(),
  HOME: grokHome(),
  GROK_HOME: path.join(grokHome(), ".grok"),
  GROK_TELEMETRY_ENABLED: "0",
  GROK_TELEMETRY_TRACE_UPLOAD: "0",
  NO_OPEN_BROWSER: "1",
});

export async function ensureGrokHome() {
  const settings = path.join(grokHome(), ".grok");
  await mkdir(settings, { recursive: true, mode: 0o700 });
  await chmod(grokHome(), 0o700);
  // Rewriting it could catch a Grok that is just starting.
  const file = path.join(settings, "sandbox.toml");
  const current = await readFile(file, "utf8").catch(() => "");
  if (current !== profile) await writeFile(file, profile);
}

export const runGrok = async (args: string[]) => {
  await ensureGrokHome();
  return runWith({ env: grokEnv(), cwd: grokHome() }, "grok", args);
};
