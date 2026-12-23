import type { UIMessage } from "ai";
import type { PlanModel } from "@/modules/accounts/contract";
import type { AgentTag } from "@/modules/agents/contract";
import type { FileChange } from "@/modules/code/contract";

/** What a subagent did for the main agent. */
export type Report = {
  agent: AgentTag;
  task: string;
  state: "working" | "done" | "failed";
  text: string;
};

/** One thing an agent did with a tool. */
export type Step = {
  kind: "setup" | "read" | "search" | "edit" | "run" | "other";
  /** The file, the search or the command. */
  title: string;
  /** Why, in the agent's words. */
  note?: string;
  state: "running" | "done" | "failed" | "denied" | "stopped";
  /** What a command printed, or why the step failed. */
  output?: string;
  files?: FileChange[];
  /** The report of the subagent that did it. The speaker's own have none. */
  reportId?: string;
};

export type MessageMetadata = {
  createdAt: string;
  /** When the reply ended. */
  endedAt?: string;
  /** Saved while the crew was still at work, so the rest is missing. */
  isDraft?: boolean;
  /** Who answered. Missing on the user's messages and on older replies. */
  agent?: AgentTag;
};
/** Who is at work, and on what as far as it says. Not stored. */
export type Working = { agent: AgentTag; thought?: string };
type DataParts = { report: Report; step: Step; working: Working };
export type MokuMessage = UIMessage<MessageMetadata, DataParts>;
export type ChatModel = Pick<PlanModel, "provider" | "id">;

/** Body of `POST /api/v1/tasks/:taskId/messages`. The server owns history. */
export type SendMessageBody = {
  message: MokuMessage;
  /** One of `GET /api/v1/models`. Left out, the first one answers. */
  model?: ChatModel;
};
