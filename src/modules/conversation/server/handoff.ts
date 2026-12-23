import { z } from "zod";
import type { CrewMember } from "@/modules/agents/server";

export type Handoff = { agent: CrewMember; task: string };

const schema = z.object({
  handoffs: z
    .array(z.object({ agent: z.string(), task: z.string().min(1).max(4_000) }))
    .max(12),
});

const isNamed = (agent: CrewMember, name: string) =>
  agent.name.toLowerCase() === name.trim().replace(/^@/, "").toLowerCase();

/** Where a handoff starts in a text that is still being written, or may start. */
export function handoffStart(text: string) {
  const start = text.search(/(`{3}\w*\s*)?\{\s*"handoffs"/);
  const maybe = start < 0 ? text.search(/[`{][`\w\s{"]{0,20}$/) : start;
  return maybe < 0 ? text.length : maybe;
}

/** Reads the main agent's JSON. Unknown agents and repeats are dropped. */
export function parseHandoffs(text: string, helpers: CrewMember[]): Handoff[] {
  let json: unknown;
  try {
    json = JSON.parse(text.slice(text.indexOf("{"), text.lastIndexOf("}") + 1));
  } catch {
    return [];
  }
  const { data } = schema.safeParse(json);
  return helpers.flatMap((agent) => {
    const found = data?.handoffs.find((item) => isNamed(agent, item.agent));
    return found ? [{ agent, task: found.task }] : [];
  });
}

/** The crew members a message names, such as `@Guard`. */
export function mentionedIn(text: string, crew: CrewMember[]) {
  let rest = text.toLowerCase();
  // Longer names first, so "@Guard Two" is not read as "@Guard".
  const byLength = crew.toSorted((a, b) => b.name.length - a.name.length);
  const found = byLength.filter(({ name }) => {
    const escaped = name.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const mention = new RegExp(`(^|\\s)@${escaped}(?![\\p{L}\\p{N}_])`, "gu");
    const next = rest.replace(mention, " ");
    const isFound = next !== rest;
    rest = next;
    return isFound;
  });
  return crew.filter((agent) => found.includes(agent));
}
