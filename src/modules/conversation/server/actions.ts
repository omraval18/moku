import { z } from "zod";
import type { CrewMember } from "@/modules/agents/server";

const task = z.string().trim().min(1).max(4_000);
const number = z.number().int().positive();

/** Everything the main agent can do with its JSON. Nothing else is read. */
const schema = z.strictObject({
  handoffs: z
    .array(z.strictObject({ agent: z.string(), task }))
    .max(12)
    .default([]),
  followUps: z
    .array(z.strictObject({ thread: number, message: task }))
    .max(12)
    .default([]),
  stop: z.array(number).max(12).default([]),
});

export type Actions = z.infer<typeof schema>;

const opening = /\{\s*"(handoffs|followUps|stop)"/;

/** Where the JSON starts in a text that is still being written, or may start. */
export function actionsStart(text: string) {
  const fenced = new RegExp(`(\`{3}\\w*\\s*)?${opening.source}`);
  const start = text.search(fenced);
  const maybe = start < 0 ? text.search(/[`{][`\w\s{"]{0,20}$/) : start;
  return maybe < 0 ? text.length : maybe;
}

/**
 * Takes the JSON out of an answer. What cannot be read is dropped as broken,
 * so the user never sees it.
 */
export function readActions(text: string) {
  const actions: Actions = { handoffs: [], followUps: [], stop: [] };
  let rest = text;
  let words = "";
  let isBroken = false;
  for (let found = opening.exec(rest); found; found = opening.exec(rest)) {
    const end = closingBrace(rest, found.index);
    const json = parse(rest.slice(found.index, end + 1));
    const read = schema.safeParse(json);
    // Some other JSON that only starts alike is part of the answer.
    if (!read.success && json && !isMeant(json)) {
      words += rest.slice(0, end + 1);
      rest = rest.slice(end + 1);
      continue;
    }
    words += rest.slice(0, found.index).replace(/`{3}\w*\s*$/, "");
    rest = end < 0 ? "" : rest.slice(end + 1).replace(/^\s*`{3}/, "");
    if (!read.success) isBroken = true;
    else {
      actions.handoffs.push(...read.data.handoffs);
      actions.followUps.push(...read.data.followUps);
      actions.stop.push(...read.data.stop);
    }
  }
  return { text: words + rest, actions, isBroken };
}

/** Even when it is wrong, it was written to act. */
const isMeant = (json: object) =>
  "handoffs" in json ||
  "followUps" in json ||
  Object.keys(json).every((key) => key === "stop");

function closingBrace(text: string, from: number) {
  let depth = 0;
  let isQuoted = false;
  for (let at = from; at < text.length; at++) {
    const char = text[at];
    if (char === "\\" && isQuoted) at++;
    else if (char === '"') isQuoted = !isQuoted;
    else if (!isQuoted && char === "{") depth++;
    else if (!isQuoted && char === "}" && --depth === 0) return at;
  }
  return -1;
}

function parse(text: string): object | undefined {
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
}

export const isNamed = (agent: CrewMember, name: string) =>
  agent.name.toLowerCase() === name.trim().replace(/^@/, "").toLowerCase();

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
