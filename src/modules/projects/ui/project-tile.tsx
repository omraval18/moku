import { cx } from "@/utils/cx";
import { type Project, type ProjectColor, projectColors } from "../contract";

const fills: Record<ProjectColor, string> = {
  blue: "bg-status-blue-background text-status-blue-text dark:bg-status-blue-text",
  orange:
    "bg-status-orange-background text-status-orange-text dark:bg-status-orange-text",
  purple:
    "bg-status-purple-background text-status-purple-text dark:bg-status-purple-text",
  lime: "bg-status-lime-background text-status-lime-text dark:bg-status-lime-text",
  rose: "bg-status-rose-background text-status-rose-text dark:bg-status-rose-text",
  cyan: "bg-status-cyan-background text-status-cyan-text dark:bg-status-cyan-text",
  yellow:
    "bg-status-yellow-background text-status-yellow-text dark:bg-status-yellow-text",
};

/** Older projects hold the name of a character, which always gives one colour. */
export function colorOf(avatar: string): ProjectColor {
  const known = projectColors.find((color) => color === avatar);
  if (known) return known;
  const sum = [...avatar].reduce((n, char) => n + char.charCodeAt(0), 0);
  return projectColors[sum % projectColors.length];
}

/**
 * A project is a letter on a colour. Characters are for agents only, so nobody
 * takes a project for somebody at work. Decorative: put the name next to it.
 */
export function ProjectTile({
  project,
  className = "size-8",
}: {
  project?: Pick<Project, "name" | "avatar">;
  className?: string;
}) {
  const { name = "", avatar = "" } = project ?? {};
  const [letter = "?"] = name.trim().toUpperCase();
  return (
    <svg
      viewBox="0 0 32 32"
      aria-hidden="true"
      className={cx(
        "shrink-0 rounded-[28%]",
        fills[colorOf(avatar)],
        className,
      )}
    >
      <text
        x="16"
        y="16"
        dy="0.36em"
        textAnchor="middle"
        className="fill-current font-bold text-[18px] dark:fill-background-full"
      >
        {letter}
      </text>
    </svg>
  );
}
