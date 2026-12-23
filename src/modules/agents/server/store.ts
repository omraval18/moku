import "server-only";
import type { Agent, Skill } from "../contract";
import { collection } from "./collection";
import { starterAgents, starterSkills } from "./starter";

const saved = collection<Agent>("agents", "Agent", starterAgents);

/** What Fixer started with when agents could not change code yet. */
const oldInstructions = "Show the exact code you would change.";
const fixer = starterAgents.find(({ id }) => id === "fixer");

/** An untouched old default follows the new one. The user's own words stay. */
const upToDate = (agent: Agent): Agent =>
  fixer && agent.instructions === oldInstructions
    ? { ...agent, instructions: fixer.instructions }
    : agent;

export const agents = {
  ...saved,
  list: async () => (await saved.list()).map(upToDate),
};
export const skills = collection<Skill>("skills", "Skill", starterSkills);
