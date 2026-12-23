import "server-only";
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import {
  type Command,
  detectCommands,
  installPackages,
} from "@/modules/code/server";
import type { Judge } from "../../ports";
import { restore, run, shield } from "../worktrees";
import { checkDiff } from "./rules";

export { isAllowed } from "./paths";

export type JudgeOptions = {
  /** Replaces what would be read from `package.json`. */
  commands?: Command[];
  /** HOME of the checks. Not Moku's own, which holds the `gh` login. */
  home?: string;
};

/** What an install needs to reach the registry. */
const passed = [
  "PATH",
  "LANG",
  "TMPDIR",
  "HTTP_PROXY",
  "HTTPS_PROXY",
  "NO_PROXY",
  "http_proxy",
  "https_proxy",
  "no_proxy",
  "NODE_EXTRA_CA_CERTS",
  "SSL_CERT_FILE",
];

/** The target's code runs here, so it gets no token and no real HOME. */
function cleanEnv(home: string) {
  return {
    ...Object.fromEntries(passed.map((name) => [name, process.env[name]])),
    HOME: home,
    CI: "1",
    COREPACK_ENABLE_DOWNLOAD_PROMPT: "0",
  } as unknown as NodeJS.ProcessEnv;
}

export function createJudge(options: JudgeOptions = {}): Judge {
  const home = options.home ?? join(tmpdir(), "moku-judge-home");

  async function runChecks(worktree: string) {
    const commands = options.commands ?? (await detectCommands(worktree));
    await mkdir(home, { recursive: true });
    for (const [name, ...args] of commands) {
      const result = await run(name, args, {
        cwd: worktree,
        env: cleanEnv(home),
      });
      if (result.code !== 0) {
        return [`\`${[name, ...args].join(" ")}\` failed:\n${result.tail}`];
      }
    }
    return [];
  }

  return {
    async install(worktree) {
      await mkdir(home, { recursive: true });
      // When it fails, the checks say so and the job gets its reason there.
      await installPackages(worktree, cleanEnv(home));
    },
    async check(job, worktree, diff) {
      await restore(worktree);
      const reasons = checkDiff(job.file, diff);
      if (reasons.length > 0) return reasons;

      await shield(worktree);
      try {
        return await runChecks(worktree);
      } catch (error) {
        return [error instanceof Error ? error.message : String(error)];
      } finally {
        await restore(worktree);
      }
    },
  };
}
