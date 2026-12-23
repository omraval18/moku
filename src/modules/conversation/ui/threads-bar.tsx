"use client";

import { ChevronDownIcon } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { AgentAvatar } from "@/modules/agents/ui";
import { useThreads } from "../client";
import { isActive } from "../contract";
import { ThreadRow } from "./thread-row";

/** The way to running threads where the details panel is not beside. */
export function ThreadsBar({ taskId }: { taskId: string }) {
  const active = useThreads(taskId).data?.threads.filter(isActive);
  if (!active?.length) return null;
  const [first] = active;
  return (
    <Collapsible className="mx-3 mb-2 overflow-hidden rounded-2xl border border-separator-border bg-background-secondary-default lg:hidden">
      <CollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-2 rounded-2xl px-3 py-2 text-start text-body-2-medium text-text-primary outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset">
        <span className="flex shrink-0 -space-x-1.5">
          {active.slice(0, 3).map(({ id, agent, state }) => (
            <AgentAvatar
              key={id}
              avatar={agent.avatar}
              isWorking={state === "working"}
              className="size-5"
            />
          ))}
        </span>
        <span className="min-w-0 flex-1 truncate">
          {active.length === 1
            ? `${first.agent.name} is on it`
            : `${active.length} threads at work`}
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-text-secondary transition-transform duration-150 group-data-panel-open:rotate-180 motion-reduce:transition-none" />
      </CollapsibleTrigger>
      <CollapsibleContent className="max-h-64 overflow-y-auto border-separator-border border-t p-1.5">
        {active.map((thread) => (
          <ThreadRow key={thread.id} thread={thread} />
        ))}
      </CollapsibleContent>
    </Collapsible>
  );
}
