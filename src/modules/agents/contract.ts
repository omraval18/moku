import { z } from "zod";
import { characters } from "@/shared/ui/character";

/** Only an implementer changes code. Everyone else reads and answers. */
export const agentRoles = [
  "coordinator",
  "implementer",
  "reviewer",
  "security",
  "specialist",
] as const;

export const moods = [
  "neutral",
  "happy",
  "wink",
  "cool",
  "love",
  "wow",
  "tongue",
  "sleepy",
  "sus",
  "angry",
  "sad",
  "dizzy",
] as const;

export const agentAvatarSchema = z.object({
  shape: z.enum(characters),
  mood: z.enum(moods),
  color: z.string().regex(/^#[0-9a-f]{6}$/i),
});

const text = (max: number) => z.string().trim().max(max);
const id = z.string().regex(/^[\w-]{1,64}$/);

export const agentInputSchema = z.object({
  /** Doubles as the `@name` in a message. */
  name: text(40).regex(/^[^@\s]+( [^@\s]+)*$/, "Use letters without an @"),
  role: z.enum(agentRoles),
  description: text(160),
  instructions: text(8_000),
  avatar: agentAvatarSchema,
  /** A model of the ChatGPT plan. `null` leaves the choice to the chat or the plan. */
  model: z.string().max(128).nullable(),
  skillIds: z.array(id).max(12),
});

export const skillLimits = { description: 1_024, content: 60_000 };

export const skillInputSchema = z.object({
  name: text(60).min(1),
  description: text(skillLimits.description),
  content: text(skillLimits.content).min(1),
});

/** Who works on a project. The main agent may hand work to the subagents. */
export const crewInputSchema = z.object({
  mainId: id,
  subagentIds: z.array(id).max(12),
  instructions: text(8_000),
});

export const agentSchema = agentInputSchema.extend({ id });
export const skillSchema = skillInputSchema.extend({
  id,
  /** Where an added skill came from, and how many linked files it has. */
  source: z.object({ id: z.string(), files: z.number().int() }).optional(),
});

export type Agent = z.infer<typeof agentSchema>;
export type AgentInput = z.infer<typeof agentInputSchema>;
export type AgentRole = Agent["role"];
export type AgentAvatar = z.infer<typeof agentAvatarSchema>;
export type Skill = z.infer<typeof skillSchema>;
export type SkillInput = z.infer<typeof skillInputSchema>;
export type Crew = z.infer<typeof crewInputSchema>;
/** What a message keeps of its author, so it outlives a deleted agent. */
export type AgentTag = Pick<Agent, "id" | "name" | "avatar">;

export const roleNames: Record<AgentRole, string> = {
  coordinator: "Coordinator",
  implementer: "Implementer",
  reviewer: "Reviewer",
  security: "Security",
  specialist: "Specialist",
};
