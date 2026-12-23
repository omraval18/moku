import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";

/** Who speaks for each agent name in the log. Matches the app's crew. */
const characters: Record<string, string> = {
  scout: "scout",
  fixer: "fixer",
  judge: "judge",
  reviewer: "tester",
  clerk: "clerk",
  gate: "clerk",
  engine: "bloom",
  "needs-you": "guard",
};

const folder = path.resolve(
  import.meta.dirname,
  "../../../../../public/characters/still",
);

/** One CSS rule per agent, so the page carries each picture once. */
export async function avatarStyles() {
  const rules = await Promise.all(
    Object.entries(characters).map(async ([agent, name]) => {
      const svg = await readFile(path.join(folder, `${name}.svg`), "base64");
      return `.av-${agent}{background-image:url(data:image/svg+xml;base64,${svg})}`;
    }),
  );
  return rules.join("\n");
}
