import { existsSync } from "node:fs";
import { readFile } from "node:fs/promises";
import { join } from "node:path";

export type Command = [name: string, ...args: string[]];

const installs: [lockfile: string, Command][] = [
  ["pnpm-lock.yaml", ["pnpm", "install", "--frozen-lockfile"]],
  ["yarn.lock", ["yarn", "install", "--frozen-lockfile"]],
  ["bun.lock", ["bun", "install", "--frozen-lockfile"]],
  ["bun.lockb", ["bun", "install", "--frozen-lockfile"]],
  ["package-lock.json", ["npm", "ci"]],
];

/** How the repo gets its packages, or nothing when it has none. */
export function installCommand(folder: string): Command | null {
  const has = (file: string) => existsSync(join(folder, file));
  if (!has("package.json")) return null;
  const known = installs.find(([file]) => has(file))?.[1];
  return known ?? ["npm", "install", "--no-package-lock"];
}

/** Install, type check, test and build, as the repo's `package.json` has them. */
export async function detectCommands(worktree: string): Promise<Command[]> {
  const has = (file: string) => existsSync(join(worktree, file));
  const install = installCommand(worktree);
  if (!install) {
    throw new Error("No package.json, so there is nothing to test with.");
  }
  const { scripts = {} } = JSON.parse(
    await readFile(join(worktree, "package.json"), "utf8"),
  );
  if (!scripts.test) throw new Error("package.json has no test script.");

  const [pm] = install;
  const script = (name: string): Command => [pm, "run", name];

  const commands = [install];
  const typecheck = ["typecheck", "type-check"].find((name) => scripts[name]);
  if (typecheck) commands.push(script(typecheck));
  else if (has("tsconfig.json")) {
    commands.push(
      pm === "npm"
        ? ["npm", "exec", "--no", "--", "tsc", "--noEmit"]
        : [pm, "exec", "tsc", "--noEmit"],
    );
  }
  commands.push(script("test"));
  if (scripts.build) commands.push(script("build"));
  return commands;
}
