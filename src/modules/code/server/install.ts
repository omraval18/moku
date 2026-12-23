import "server-only";
import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { type Command, installCommand } from "./commands";

/** What an install said when it failed, or `null` when it went well. */
type Failure = string | null;

// Dev reloads re-evaluate this module and must not install twice.
const shared = globalThis as {
  mokuInstalls?: Map<string, Promise<Failure>>;
};
shared.mokuInstalls ??= new Map();
const installs = shared.mokuInstalls;

/**
 * Without the repo's own scripts, which must only run inside the sandbox. A
 * repo's `.npmrc` could also name another program as git.
 */
const withoutScripts: Record<string, string[]> = {
  npm: ["--ignore-scripts", "--git=git"],
  pnpm: ["--ignore-scripts", "--ignore-pnpmfile"],
  bun: ["--ignore-scripts"],
};

/**
 * Agents have no network, so Moku gets the packages, once per folder. Returns
 * nothing when there is nothing to do.
 */
export function installPackages(
  folder: string,
  env = userEnv(),
): Promise<Failure> | null {
  const marker = path.join(folder, "node_modules", ".moku-installed");
  // An agent that tried to install by itself can leave a half empty folder.
  const isDone =
    existsSync(marker) && existsSync(path.join(folder, "node_modules/.bin"));
  const known = installs.get(folder);
  if (known) return known;
  const command = isDone ? null : installCommand(folder);
  // Yarn can be told by the repo to run a program of the repo.
  if (!command || !withoutScripts[command[0]]) return null;
  const job = install(folder, command, env)
    .then(() => writeFile(marker, ""))
    .then(() => null)
    .catch((error: Error) => error.message.trim().slice(-1_500))
    .finally(() => installs.delete(folder));
  installs.set(folder, job);
  return job;
}

const userEnv = (): NodeJS.ProcessEnv => ({
  NODE_ENV: "development",
  PATH: process.env.PATH,
  HOME: process.env.HOME,
  CI: "1",
});

const install = (
  folder: string,
  [program, ...args]: Command,
  env: NodeJS.ProcessEnv,
) =>
  new Promise<void>((resolve, reject) => {
    execFile(
      program,
      [...args, ...withoutScripts[program]],
      {
        cwd: folder,
        env,
        timeout: 5 * 60_000,
        maxBuffer: 16 * 1024 * 1024,
      },
      (error, stdout, stderr) =>
        error
          ? reject(new Error(`${stdout}\n${stderr}`.trim() || error.message))
          : resolve(),
    );
  });
