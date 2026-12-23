import { type SkillPack, writePacks } from "@/modules/agents/server";
import { hideFromGit } from "@/modules/code/server";
import { gitPath } from "../worktrees/recover";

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
  if (packs.size) await hideFromGit(await gitPath(worktree, "info/exclude"));
  await writePacks(worktree, [...packs.values()]);
}
