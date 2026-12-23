import {
  Character,
  type CharacterName,
  characters,
} from "@/shared/ui/character";

/** An unknown key always lands on the same character. */
function characterFor(avatar: string): CharacterName {
  const known = characters.find((name) => name === avatar);
  if (known) return known;
  const sum = [...avatar].reduce((n, char) => n + char.charCodeAt(0), 0);
  return characters[sum % characters.length];
}

export function ProjectAvatar({
  avatar,
  ...props
}: {
  avatar: string;
  isAnimated?: boolean;
  className?: string;
}) {
  return <Character name={characterFor(avatar)} {...props} />;
}
