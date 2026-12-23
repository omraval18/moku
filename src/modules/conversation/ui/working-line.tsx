import { useWorkingAgent } from "@/modules/agents/client";
import { AgentAvatar } from "@/modules/agents/ui";

/** Shown while an answer is on its way but has no text yet. */
export function WorkingLine({ taskId }: { taskId: string }) {
  const agent = useWorkingAgent(taskId);
  return (
    <p className="flex items-center gap-2 self-start text-body-medium">
      {agent && (
        <AgentAvatar avatar={agent.avatar} isWorking className="size-6" />
      )}
      <span className="agent-progress-loading-text">
        {agent ? `${agent.name} is thinking…` : "Thinking…"}
      </span>
    </p>
  );
}
