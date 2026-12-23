import "server-only";
import type { Agent, Skill } from "../contract";
import { collection } from "./collection";
import { starterAgents, starterSkills } from "./starter";

export const agents = collection<Agent>("agents", "Agent", starterAgents);
export const skills = collection<Skill>("skills", "Skill", starterSkills);
