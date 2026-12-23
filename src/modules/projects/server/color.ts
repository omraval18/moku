import { type Project, type ProjectColor, projectColors } from "../contract";

/** The least used color, so repeats only start once every one is taken. */
export function pickColor(projects: Project[]): ProjectColor {
  const uses = (color: string) =>
    projects.filter((project) => project.avatar === color).length;
  return projectColors.reduce((best, color) =>
    uses(color) < uses(best) ? color : best,
  );
}
