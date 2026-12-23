import { ChevronDownIcon } from "lucide-react";
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible";
import { AgentAvatar } from "@/modules/agents/ui";
import type { Report } from "../contract";
import { Markdown } from "./markdown";
import { type StepItem, StepList } from "./step-list";

const states: Record<Report["state"], string> = {
  working: "Working…",
  done: "Reported back",
  failed: "Did not finish",
};

/** What the main agent asked a subagent for, and what came back. */
export function ReportCard({
  report: { agent, task, state, text },
  items,
  isLive,
}: {
  report: Report;
  /** What it did for that. */
  items: StepItem[];
  isLive: boolean;
}) {
  const isWorking = state === "working" && isLive;
  return (
    <Collapsible className="rounded-2xl border border-separator-border bg-background-tertiary-default/40">
      <CollapsibleTrigger className="group flex w-full cursor-pointer items-center gap-2.5 rounded-2xl p-2.5 text-start outline-none focus-visible:ring-2 focus-visible:ring-ring">
        <AgentAvatar
          avatar={agent.avatar}
          isWorking={isWorking}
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
          className="shrink-0 text-caption-1-medium text-text-secondary"
        >
          {states[state === "working" && !isLive ? "failed" : state]}
        </span>
        <ChevronDownIcon className="size-4 shrink-0 text-text-secondary transition-transform duration-150 group-data-panel-open:rotate-180 motion-reduce:transition-none" />
      </CollapsibleTrigger>
      {isWorking && items.length > 0 && (
        <div className="px-3 pb-2.5">
          <StepList items={items} isLive />
        </div>
      )}
      <CollapsibleContent className="border-separator-border border-t p-3 text-body-regular">
        <p className="mb-3 text-body-2-regular text-text-secondary">{task}</p>
        {!isWorking && items.length > 0 && (
          <div className="mb-3">
            <StepList items={items} isLive={false} />
          </div>
        )}
        {text && <Markdown>{text}</Markdown>}
      </CollapsibleContent>
    </Collapsible>
  );
}
