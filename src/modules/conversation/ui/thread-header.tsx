"use client";

import { ArrowLeftIcon } from "lucide-react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { useCrew } from "@/modules/agents/client";
import { AgentAvatar } from "@/modules/agents/ui";
import { useThreads } from "../client";
import { Elapsed } from "./elapsed";
import { stateNames } from "./thread-state";

/** Whose thread is open, and the way back to the main agent. */
export function ThreadHeader({
  taskId,
  threadId,
  projectId,
}: {
  taskId: string;
  threadId: string;
  projectId: string;
}) {
  const thread = useThreads(taskId).data?.threads.find(
    ({ id }) => id === threadId,
  );
  const main = useCrew(projectId).members[0];
  return (
    <div className="flex items-center gap-2 border-separator-border border-b px-3 pb-2">
      <Link
        href={`/t/${taskId}`}
        className={buttonVariants({ variant: "outline", size: "sm" })}
      >
        <ArrowLeftIcon className="rtl:rotate-180" />
        <span className="sr-only">Back to </span>
        {main?.name ?? "Conversation"}
      </Link>
      {thread && (
        <>
          <AgentAvatar
            avatar={thread.agent.avatar}
            isWorking={thread.state === "working"}
            className="ms-1 size-6"
          />
          <h2 className="min-w-0 flex-1 truncate text-body-medium text-text-primary">
            {thread.agent.name}
            <span className="ms-2 text-body-2-regular text-text-secondary">
              {thread.task}
            </span>
          </h2>
          <span
            aria-live="polite"
            className="shrink-0 text-caption-1-medium text-text-secondary"
          >
            {stateNames[thread.state]}
          </span>
          <Elapsed thread={thread} />
        </>
      )}
    </div>
  );
}
