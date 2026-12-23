import { expect, test } from "vitest";
import type { CrewMember } from "@/modules/agents/server";
import { mentionedIn, parseHandoffs } from "./handoff";

const crew = ["Guard", "Guard Two", "Fixer"].map(
  (name) => ({ name }) as CrewMember,
);
const names = (agents: CrewMember[]) => agents.map(({ name }) => name);

test("finds the named agents, longest name first", () => {
  expect(names(mentionedIn("@guard two, look", crew))).toEqual(["Guard Two"]);
  expect(names(mentionedIn("@Fixer and @Guard.", crew))).toEqual([
    "Guard",
    "Fixer",
  ]);
  expect(mentionedIn("me@guard.dev @Guardian", crew)).toEqual([]);
});

test("keeps handoffs to known agents only", () => {
  const text =
    '```json\n{"handoffs":[{"agent":"fixer","task":"Fix"},{"agent":"Root","task":"x"}]}\n```';
  expect(parseHandoffs(text, crew)).toEqual([{ agent: crew[2], task: "Fix" }]);
  expect(parseHandoffs("{ not json", crew)).toEqual([]);
});
