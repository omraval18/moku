import type { Agent } from "@/modules/agents/contract";
import { AgentAvatar } from "@/modules/agents/ui";
import { cx } from "@/utils/cx";

export function MentionList({
  id,
  agents,
  active,
  onPick,
}: {
  id: string;
  agents: Agent[];
  active: number;
  onPick: (agent: Agent) => void;
}) {
  return (
    <div
      id={id}
      role="listbox"
      aria-label="Agents"
      className="absolute inset-x-0 bottom-full z-10 mb-2 max-h-64 overflow-y-auto rounded-2xl bg-popover p-1 shadow-lg ring-1 ring-foreground/10"
    >
      {agents.map((agent, index) => (
        <div
          key={agent.id}
          id={`${id}-${index}`}
          role="option"
          aria-selected={index === active}
          // Focus stays in the message.
          tabIndex={-1}
          onPointerDown={(event) => {
            event.preventDefault();
            onPick(agent);
          }}
          className={cx(
            "flex cursor-pointer items-center gap-2.5 rounded-xl p-2 hover:bg-background-tertiary-hover/50",
            index === active && "bg-background-tertiary-hover/70",
          )}
        >
          <AgentAvatar avatar={agent.avatar} className="size-7" />
          <span className="shrink-0 text-body-medium">{agent.name}</span>
          <span className="truncate text-body-2-regular text-text-secondary">
            {agent.description}
          </span>
        </div>
      ))}
    </div>
  );
}
