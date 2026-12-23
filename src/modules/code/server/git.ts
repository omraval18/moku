import "server-only";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { repoToken } from "@/modules/github/server";

const exec = promisify(execFile);

/** Reads a repo of GitHub with Moku's app, or as anyone when it is public. */
export async function gitFor(repo: string) {
  const env = envWith(await repoToken(repo).catch(() => null));
  const run = async (...args: string[]) => {
    const { stdout } = await exec("git", args, {
      env,
      timeout: 5 * 60_000,
      maxBuffer: 64 * 1024 * 1024,
    });
    return stdout.trim();
  };
  return { url: `https://github.com/${repo}.git`, run };
}

/**
 * Nobody's own git settings, so no filter, hook or saved login takes part. The
 * token is in the environment, where other users cannot see it in a list of
 * commands, and never in the repo's config.
 */
function envWith(token: string | null): NodeJS.ProcessEnv {
  const login = Buffer.from(`x-access-token:${token}`).toString("base64");
  const settings = [
    ["core.symlinks", "false"],
    ["core.hooksPath", "/dev/null"],
    ...(token
      ? [
          [
            "http.https://github.com/.extraheader",
            `AUTHORIZATION: basic ${login}`,
          ],
        ]
      : []),
  ];
  return {
    NODE_ENV: process.env.NODE_ENV,
    PATH: process.env.PATH,
    HOME: process.env.HOME,
    GIT_TERMINAL_PROMPT: "0",
    GIT_CONFIG_NOSYSTEM: "1",
    GIT_CONFIG_GLOBAL: "/dev/null",
    GIT_CONFIG_COUNT: String(settings.length),
    ...Object.fromEntries(
      settings.flatMap(([key, value], index) => [
        [`GIT_CONFIG_KEY_${index}`, key],
        [`GIT_CONFIG_VALUE_${index}`, value],
      ]),
    ),
  };
}
