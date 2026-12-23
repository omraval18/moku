import "server-only";
import { loadCrew } from "@/modules/agents/server";
import { listProjects } from "@/modules/projects/server";
import type { NightCrew } from "./agents";

/**
 * The crew of the project with this repo, set to the night's jobs. The main
 * agent plans, the first implementer writes, and reviewers and security check.
 */
export async function nightCrew(repo: string): Promise<NightCrew> {
  const project = (await listProjects()).find(
    (item) => item.repo.toLowerCase() === repo.toLowerCase(),
  );
  // A repo without a project works with the starter crew.
  const { main, subagents } = await loadCrew(project?.id ?? "none");
  const all = [main, ...subagents];
  const fixer = all.find(({ role }) => role === "implementer");
  const reviewers = all.filter(
    ({ role }) => role === "reviewer" || role === "security",
  );
  if (!fixer) throw new Error("The crew has no implementer to write the fix");
  if (!reviewers.length) {
    throw new Error("The crew has no reviewer or security agent");
  }
  return { scout: main, fixer, reviewers: reviewers };
}
