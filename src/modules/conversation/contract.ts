import type { UIMessage } from "ai";

export type MessageMetadata = { createdAt: string };
export type MokuMessage = UIMessage<MessageMetadata>;

/** Body of `POST /api/v1/tasks/:taskId/messages`. The server owns history. */
export type SendMessageBody = { message: MokuMessage };
