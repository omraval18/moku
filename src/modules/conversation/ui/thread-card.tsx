"use client";

import { ChevronRightIcon } from "lucide-react";
import Link from "next/link";
import { AgentAvatar } from "@/modules/agents/ui";
import { threadPath, useThreads } from "../client";
import type { ThreadRef } from "../contract";
import { nowOf } from "./thread-state";

/** Where the conversation handed work to a thread, with how it is going. */
export function ThreadCard({
  taskId,
  handed: { id, agent, task },
}: {
  taskId: string;
  handed: ThreadRef;
}) {
  const found = useThreads(taskId).data?.threads.find((t) => t.id === id);
  // Once the thread was asked something else, this card is history.
  const thread = found?.task === task ? found : undefined;
  return (
    <Link
      href={threadPath(taskId, id)}
      className="flex min-w-0 items-center gap-2.5 rounded-2xl border border-separator-border bg-background-tertiary-default/40 p-2.5 outline-none hover:bg-background-tertiary-default focus-visible:ring-2 focus-visible:ring-ring"
    >
      <AgentAvatar
        avatar={agent.avatar}
        isWorking={thread?.state === "working"}
        className="size-7"
      />
      <span className="min-w-0 flex-1">
        <span className="block text-body-medium">{agent.name}</span>
        <span className="block truncate text-body-2-regular text-text-secondary">
          {task}
        </span>
      </span>
      <span
        aria-live="polite"
        className="max-w-[35%] shrink-0 truncate text-caption-1-medium text-text-secondary"
      >
        {thread && nowOf(thread)}
      </span>
      <ChevronRightIcon
        aria-hidden
        className="size-4 shrink-0 text-text-secondary rtl:rotate-180"
      />
    </Link>
  );
}
