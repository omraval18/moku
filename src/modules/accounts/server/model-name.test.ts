import { expect, test } from "vitest";
import { modelName } from "./model-name";

test.each([
  ["gpt-6.3-astra", "GPT-6.3 Astra"],
  ["claude-opus-5-6", "Opus 5.6"],
  ["claude-sonnet-5", "Sonnet 5"],
  ["claude-haiku-4-5-20251001", "Haiku 4.5"],
  ["grok-4.7", "Grok 4.7"],
  ["o9", "o9"],
])("%s is shown as %s", (id, name) => {
  expect(modelName(id)).toBe(name);
});
