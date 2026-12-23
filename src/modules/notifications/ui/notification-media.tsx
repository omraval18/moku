import { AgentAvatar } from "@/modules/agents/ui";
import { cx } from "@/utils/cx";
import type { Notification } from "../contract";
import { lookOf } from "./kinds";

/** The agent who did it, marked with what happened. Without one, only the mark. */
export function NotificationMedia({ item }: { item: Notification }) {
  const { Icon, tone } = lookOf(item);
  if (!item.agent) {
    return (
      <span
        className={cx(
          "grid size-9 shrink-0 place-items-center rounded-xl",
          tone,
        )}
      >
        <Icon aria-hidden="true" className="size-4.5" />
      </span>
    );
  }
  return (
    <span className="relative size-9 shrink-0">
      <AgentAvatar avatar={item.agent.avatar} className="size-9" />
      <span className="absolute -end-1 -bottom-1 rounded-full bg-popover p-0.5">
        <span
          className={cx("grid size-4 place-items-center rounded-full", tone)}
        >
          <Icon aria-hidden="true" className="size-2.5" />
        </span>
      </span>
    </span>
  );
}
