import type { UIMessage } from "ai";
import type { PlanModel } from "@/modules/accounts/contract";
import type { AgentTag } from "@/modules/agents/contract";

/** What a subagent did for the main agent. */
export type Report = {
  agent: AgentTag;
  task: string;
  state: "working" | "done" | "failed";
  text: string;
};

export type MessageMetadata = {
  createdAt: string;
  /** Who answered. Missing on the user's messages and on older replies. */
  agent?: AgentTag;
};
/** `working` names the agent at work and is not stored. */
type DataParts = { report: Report; working: AgentTag };
export type MokuMessage = UIMessage<MessageMetadata, DataParts>;
export type ChatModel = Pick<PlanModel, "provider" | "id">;

/** Body of `POST /api/v1/tasks/:taskId/messages`. The server owns history. */
export type SendMessageBody = {
  message: MokuMessage;
  /** One of `GET /api/v1/models`. Left out, the first one answers. */
  model?: ChatModel;
};
