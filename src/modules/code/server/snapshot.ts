import "server-only";
import { existsSync } from "node:fs";
import { mkdir, readdir, rename, rm, stat } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";
import type { Project } from "@/modules/projects/contract";
import type { ReadyCode } from "../contract";
import { gitFor } from "./git";
import { inspect } from "./inspect";

/** The files of one commit, in a folder that never changes again. */
export type Snapshot = ReadyCode & { folder: string };

/**
 * Outside this checkout. An agent looks for its project upwards, and must not
 * find Moku's own code and secrets there.
 */
export const workRoot = () =>
  path.resolve(
    /* turbopackIgnore: true */ process.env.MOKU_WORK_DIR ||
      path.join(homedir(), ".moku"),
  );

/** The project's git data, which snapshots and workspaces share. */
export const storeOf = (projectId: string) =>
  path.join(workRoot(), "code", projectId, "git");

/** They can make an agent program start commands that the repo chose. */
export const agentSettings = [
  ".claude",
  ".cursor",
  ".grok",
  ".mcp.json",
  ".tirion",
  "tirion-settings.toml",
];

const keptMs = 60 * 60_000;

/** The newest commit of the default branch. Downloads only what is new. */
export async function takeSnapshot({ id, repo }: Project): Promise<Snapshot> {
  const base = path.join(workRoot(), "code", id);
  const store = storeOf(id);
  const { run, ask, url } = await gitFor(repo);

  const head = await ask("ls-remote", "--symref", url, "HEAD");
  const branch = head.match(/^ref: refs\/heads\/(\S+)\s+HEAD$/m)?.[1];
  const commit = head.match(/^([0-9a-f]{40,64})\s+HEAD$/m)?.[1];
  if (!branch || !commit) throw new Error("The repo is empty");

  const folder = path.join(base, commit);
  if (!existsSync(folder)) {
    await mkdir(base, { recursive: true, mode: 0o700 });
    await run("init", "-q", "--bare", store);
    const git = [`--git-dir=${store}`];
    await run(...git, "fetch", "-q", "--depth=1", "--no-tags", url, commit);
    const draft = path.join(base, `draft-${commit}`);
    await rm(draft, { recursive: true, force: true });
    await mkdir(draft);
    const tree = [...git, `--work-tree=${draft}`];
    await run(...tree, "read-tree", commit);
    await run(...tree, "checkout-index", "-a", "-f", `--prefix=${draft}/`);
    for (const name of agentSettings) {
      await rm(path.join(draft, name), { recursive: true, force: true });
    }
    await rename(draft, folder);
    await removeOld(base, commit);
  }
  return {
    ...(await inspect(folder)),
    state: "ready",
    folder,
    branch,
    commit,
  };
}

/** A reply that started before the new commit may still read the old files. */
async function removeOld(base: string, commit: string) {
  for (const name of await readdir(base)) {
    if (name === "git" || name === commit) continue;
    const folder = path.join(base, name);
    const { ctimeMs } = await stat(folder);
    if (Date.now() - ctimeMs < keptMs) continue;
    await rm(folder, { recursive: true, force: true });
  }
}
