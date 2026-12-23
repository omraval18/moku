import { run } from "./exec";

/** A target repo's hooks must never run next to Moku's tokens. */
const safe = ["core.hooksPath=/dev/null", "core.fsmonitor=false"];
/** `gh` hands git the token, so it never appears in a URL. */
const auth = [
  "credential.helper=",
  "credential.helper=!gh auth git-credential",
];

const flags = [...safe, ...auth, "core.quotePath=false"].flatMap((c) => [
  "-c",
  c,
]);

export function tryGit(cwd: string, ...args: string[]) {
  return run("git", [...flags, ...args], {
    cwd,
    env: { ...process.env, GIT_TERMINAL_PROMPT: "0" },
  });
}

export async function git(cwd: string, ...args: string[]) {
  const result = await tryGit(cwd, ...args);
  if (result.code !== 0) {
    throw new Error(`git ${args[0]} failed: ${result.tail}`);
  }
  return result.stdout;
}
