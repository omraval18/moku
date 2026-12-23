import "server-only";
import type { AgentTag } from "@/modules/agents/contract";
import { replyKey } from "@/modules/notifications/contract";
import { notify } from "@/modules/notifications/server";
import type { Project } from "@/modules/projects/contract";
import type { Task } from "@/modules/tasks/contract";
import type { MokuMessage } from "../contract";
import { toPreview } from "./preview";

type Outcome = {
  task: Task;
  project: Project;
  agent: AgentTag;
  reply: MokuMessage;
  /** Why the reply broke off. */
  failure?: string;
};

/** Only whoever asked hears about the answer. */
export const tellSender = (
  userId: string,
  { task, project, agent, reply, failure }: Outcome,
) =>
  notify(
    { userId },
    {
      key: replyKey(task.id),
      kind: failure ? "reply_failed" : "reply",
      title: failure
        ? `${agent.name} could not finish`
        : `${agent.name} replied`,
      body: failure ?? toPreview(reply),
      place: `${project.name} · ${task.title}`,
      href: `/t/${task.id}`,
      agent,
    },
  );
