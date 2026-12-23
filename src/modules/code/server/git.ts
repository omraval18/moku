import "server-only";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { repoToken } from "@/modules/github/server";

const exec = promisify(execFile);

async function run(
  env: NodeJS.ProcessEnv,
  args: string[],
  timeout = 5 * 60_000,
) {
  const { stdout } = await exec("git", args, {
    env,
    timeout,
    maxBuffer: 64 * 1024 * 1024,
  });
  return stdout.trim();
}

/** For work on this machine, without any login. */
export const git = (...args: string[]) => run(envWith(null), args);

/** Reads a repo of GitHub with Moku's app, or as anyone when it is public. */
export async function gitFor(repo: string) {
  const env = envWith(await repoToken(repo).catch(() => null));
  return {
    url: `https://github.com/${repo}.git`,
    run: (...args: string[]) => run(env, args),
    /** For a short question. A connection that hangs gets a second try. */
    ask: (...args: string[]) => {
      const ask = () => run(env, args, 12_000);
      return ask().catch(ask);
    },
  };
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
    ["core.fsmonitor", "false"],
    ["diff.ignoreSubmodules", "all"],
    ["commit.gpgSign", "false"],
    ["credential.helper", ""],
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
