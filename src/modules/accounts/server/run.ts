import "server-only";
import { execFile } from "node:child_process";

type Options = { env: NodeJS.ProcessEnv; cwd: string };

/** Runs one command to its end. A missing program rejects with `ENOENT`. */
export function runWith(
  { env, cwd }: Options,
  command: string,
  args: string[],
) {
  return new Promise<{ ok: boolean; stdout: string }>((resolve, reject) => {
    execFile(command, args, { env, cwd, timeout: 20_000 }, (error, stdout) => {
      if (error?.code === "ENOENT") reject(error);
      else resolve({ ok: !error, stdout });
    });
  });
}
