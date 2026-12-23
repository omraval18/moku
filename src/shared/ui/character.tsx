import { Art } from "./art";

/** The crew. Each name is a file in `public/characters/still` and `/animated`. */
export const characters = [
  "bloom",
  "clerk",
  "deps",
  "docs",
  "fixer",
  "guard",
  "judge",
  "nap",
  "oops",
  "scout",
  "spooky",
  "tester",
] as const;

export type CharacterName = (typeof characters)[number];

export function Character({
  name,
  isAnimated = false,
  className = "size-8",
}: {
  name: CharacterName;
  isAnimated?: boolean;
  className?: string;
}) {
  return (
    <Art
      src={`/characters/${isAnimated ? "animated" : "still"}/${name}.svg`}
      className={className}
    />
  );
}
