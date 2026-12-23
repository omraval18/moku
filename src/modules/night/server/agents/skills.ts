import { appendFile, mkdir, readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import {
  type SkillPack,
  skillsPattern,
  writePacks,
} from "@/modules/agents/server";
import { git } from "../worktrees";

/**
 * Puts the workers' skills into the worktree, because an agent may not read
 * outside it. Git ignores them, so they reach neither the diff nor the PR.
 * Written before every run, so a run cannot change them for the next one.
 */
export async function installSkills(
  worktree: string,
  workers: { packs: SkillPack[] }[],
) {
  const packs = new Map(
    workers
      .flatMap((worker) => worker.packs)
      .map((pack) => [pack.folder, pack]),
  );
  if (packs.size) await exclude(worktree);
  await writePacks(worktree, [...packs.values()]);
}

async function exclude(worktree: string) {
  const name = await git(worktree, "rev-parse", "--git-path", "info/exclude");
  const file = resolve(worktree, name.trim());
  const current = await readFile(file, "utf8").catch(() => "");
  if (current.split("\n").includes(skillsPattern)) return;
  await mkdir(dirname(file), { recursive: true });
  await appendFile(file, `\n${skillsPattern}\n`);
}
