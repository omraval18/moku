import Link from "next/link";
import { AgentAvatar } from "@/modules/agents/ui";
import { cx } from "@/utils/cx";
import { threadPath } from "../client";
import type { Thread } from "../contract";
import { Elapsed } from "./elapsed";
import { nowOf } from "./thread-state";

/** One thread in a list. A click opens it. */
export function ThreadRow({
  thread,
  isOpen = false,
  onOpen,
}: {
  thread: Thread;
  isOpen?: boolean;
  onOpen?: () => void;
}) {
  const { taskId, id, agent, task, state } = thread;
  return (
    <Link
      href={threadPath(taskId, id)}
      aria-current={isOpen ? "page" : undefined}
      onClick={onOpen}
      className={cx(
        "flex min-w-0 items-start gap-2.5 rounded-xl p-1.5 outline-none hover:bg-background-tertiary-default focus-visible:ring-2 focus-visible:ring-ring",
        isOpen && "bg-background-tertiary-default",
      )}
    >
      <AgentAvatar
        avatar={agent.avatar}
        isWorking={state === "working"}
        className="mt-0.5 size-7"
      />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex items-baseline gap-2">
          <span className="min-w-0 flex-1 truncate text-body-medium text-text-primary">
            {agent.name}
          </span>
          <Elapsed thread={thread} />
        </span>
        <span className="truncate text-body-2-regular text-text-secondary">
          {task}
        </span>
        <span className="truncate text-caption-1-medium text-text-secondary">
          {nowOf(thread)}
        </span>
      </span>
    </Link>
  );
}
