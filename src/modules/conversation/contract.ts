import type { UIMessage } from "ai";
import type { PlanModel } from "@/modules/accounts/contract";

export type MessageMetadata = { createdAt: string };
export type MokuMessage = UIMessage<MessageMetadata>;
export type ChatModel = Pick<PlanModel, "provider" | "id">;

/** Body of `POST /api/v1/tasks/:taskId/messages`. The server owns history. */
export type SendMessageBody = {
  message: MokuMessage;
  /** One of `GET /api/v1/models`. Left out, the first one answers. */
  model?: ChatModel;
};
