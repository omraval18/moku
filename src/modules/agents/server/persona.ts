import { type Agent, roleNames, type Skill } from "../contract";

/** An agent gets the text of its own skills only, so it can't use another's. */
export function personaOf(
  agent: Agent,
  skills: Skill[],
  projectInstructions: string,
) {
  const own = skills.filter(({ id }) => agent.skillIds.includes(id));
  return [
    `You are ${agent.name}, the ${roleNames[agent.role].toLowerCase()} of the crew. ${agent.description}`,
    agent.instructions,
    projectInstructions && `# Project instructions\n${projectInstructions}`,
    ...own.map((skill) => `# Skill: ${skill.name}\n${skill.content}`),
  ]
    .filter(Boolean)
    .join("\n\n");
}
