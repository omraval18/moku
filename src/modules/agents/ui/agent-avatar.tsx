import { cx } from "@/utils/cx";
import type { AgentAvatar as Avatar } from "../contract";
import { bodies, faces } from "./avatar-art";

/** Decorative: put the agent's name next to it. */
export function AgentAvatar({
  avatar: { shape, mood, color },
  isWorking = false,
  className = "size-8",
}: {
  avatar: Avatar;
  isWorking?: boolean;
  className?: string;
}) {
  const { art, face } = bodies[shape];
  return (
    <svg
      viewBox="0 0 100 100"
      aria-hidden="true"
      style={{ color }}
      className={cx(
        "shrink-0",
        isWorking && "motion-safe:animate-agent-work",
        className,
      )}
    >
      {art}
      <g transform={face}>
        {/* Whoever sets these variables decides where the face looks. */}
        <g className="translate-x-(--look-x,0px) translate-y-(--look-y,0px) transition-transform duration-300 ease-out">
          {faces[mood]}
        </g>
      </g>
    </svg>
  );
}
