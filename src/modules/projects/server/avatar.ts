import type { Project } from "../contract";

/** In order of preference: the later ones double as pipeline and status signs. */
const avatars = [
  "bloom",
  "spooky",
  "deps",
  "docs",
  "tester",
  "nap",
  "scout",
  "fixer",
  "judge",
  "clerk",
  "guard",
  "oops",
];

/** The least used avatar, so repeats only start once every one is taken. */
export function pickAvatar(projects: Project[]): string {
  const uses = (avatar: string) =>
    projects.filter((project) => project.avatar === avatar).length;
  return avatars.reduce((best, avatar) =>
    uses(avatar) < uses(best) ? avatar : best,
  );
}
