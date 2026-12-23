import { expect, test } from "vitest";
import type { CrewMember } from "@/modules/agents/server";
import { actionsStart, mentionedIn, readActions } from "./actions";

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

test("takes the JSON out of an answer", () => {
  const read = readActions(
    'On it.\n```json\n{"handoffs":[{"agent":"Fixer","task":"Fix"}],"stop":[2]}\n```\nMore soon.',
  );
  expect(read.text.replace(/\s+/g, " ").trim()).toBe("On it. More soon.");
  expect(read.actions).toMatchObject({
    handoffs: [{ agent: "Fixer", task: "Fix" }],
    stop: [2],
  });
});

test("never lets broken JSON through, and leaves other JSON alone", () => {
  for (const json of [
    '{"handoffs":[{"agent":"Fixer"',
    '{"followUps":[{"thread":"one","message":"x"}]}',
    '{"handoffs":[],"extra":1}',
  ]) {
    expect(readActions(`Sure. ${json}`)).toMatchObject({
      text: "Sure. ",
      isBroken: true,
    });
  }
  const own = 'Use {"stop": true, "port": 3}.';
  expect(readActions(own)).toMatchObject({ text: own, isBroken: false });
});

test("finds the JSON in a text as it grows", () => {
  const shown = (text: string) => text.slice(0, actionsStart(text));
  expect(shown("Fixer does it.\n``")).toBe("Fixer does it.\n");
  expect(shown('Fixer does it.\n```json\n{"handoffs": [{"agent')).toBe(
    "Fixer does it.\n",
  );
  expect(shown("See `src/app.ts` and {this} thing")).toBe(
    "See `src/app.ts` and {this} thing",
  );
});
