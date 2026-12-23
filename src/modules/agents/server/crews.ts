import "server-only";
import { AppError, jsonFile } from "@/shared/server";
import type { Agent, Crew } from "../contract";
import { personaOf } from "./persona";
import { isPack, packOf, type SkillPack } from "./skill-files";
import { starterCrew } from "./starter";
import { agents, skills } from "./store";

const crews = () => jsonFile<Record<string, Crew>>(["crews"], {});

/** An agent with everything its prompt needs. */
export type CrewMember = Agent & { persona: string; packs: SkillPack[] };

/** The project's crew without agents that were deleted since. */
export async function getCrew(projectId: string): Promise<Crew> {
  const [all, saved] = await Promise.all([agents.list(), crews().read()]);
  const crew = saved[projectId] ?? starterCrew;
  const isKnown = (id: string) => all.some((agent) => agent.id === id);
  const fallback =
    all.find(({ role }) => role === "coordinator") ?? (all[0] as Agent);
  const mainId = isKnown(crew.mainId) ? crew.mainId : fallback.id;
  const subagentIds = crew.subagentIds.filter(
    (id) => id !== mainId && isKnown(id),
  );
  return { ...crew, mainId, subagentIds };
}

export async function setCrew(projectId: string, crew: Crew): Promise<Crew> {
  const all = await agents.list();
  const ids = [crew.mainId, ...crew.subagentIds];
  if (ids.some((id) => !all.some((agent) => agent.id === id))) {
    throw new AppError("invalid_request", "One of these agents is gone");
  }
  await crews().update((saved) => ({ ...saved, [projectId]: crew }));
  return getCrew(projectId);
}

/** The crew as agents that are ready to run. */
export async function loadCrew(projectId: string) {
  const [crew, all, allSkills] = await Promise.all([
    getCrew(projectId),
    agents.list(),
    skills.list(),
  ]);
  const member = async (id: string): Promise<CrewMember[]> => {
    const agent = all.find((item) => item.id === id);
    if (!agent) return [];
    const own = allSkills.filter((skill) => agent.skillIds.includes(skill.id));
    const packs = await Promise.all(own.filter(isPack).map(packOf));
    const persona = personaOf(agent, own, packs, crew.instructions);
    return [{ ...agent, persona, packs }];
  };
  const [[main], ...subagents] = await Promise.all(
    [crew.mainId, ...crew.subagentIds].map(member),
  );
  return { main, subagents: subagents.flat() };
}
