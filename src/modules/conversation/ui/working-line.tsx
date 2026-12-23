import { useThought, useWorkingAgent } from "@/modules/agents/client";
import { AgentAvatar } from "@/modules/agents/ui";

/** Who is at work and on what, until the answer itself is being written. */
export function WorkingLine({ taskId }: { taskId: string }) {
  const agent = useWorkingAgent(taskId);
  const thought = useThought(taskId);
  return (
    <p className="flex max-w-full items-center gap-2 self-start text-body-medium">
      {agent && (
        <AgentAvatar
          avatar={agent.avatar}
          isWorking
          className="size-6 shrink-0"
        />
      )}
      <span className="agent-progress-loading-text truncate">
        {thought ?? (agent ? `${agent.name} is thinking…` : "Thinking…")}
      </span>
    </p>
  );
}
