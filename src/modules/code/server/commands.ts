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

/** Install, type check, test and build, as the repo's `package.json` has them. */
export async function detectCommands(worktree: string): Promise<Command[]> {
  const has = (file: string) => existsSync(join(worktree, file));
  if (!has("package.json")) {
    throw new Error("No package.json, so there is nothing to test with.");
  }
  const { scripts = {} } = JSON.parse(
    await readFile(join(worktree, "package.json"), "utf8"),
  );
  if (!scripts.test) throw new Error("package.json has no test script.");

  const install: Command = installs.find(([file]) => has(file))?.[1] ?? [
    "npm",
    "install",
    "--no-package-lock",
  ];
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
