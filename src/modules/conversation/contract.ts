import type { UIMessage } from "ai";

export type MessageMetadata = { createdAt: string };
export type MokuMessage = UIMessage<MessageMetadata>;

/** Models a conversation can use, by AI Gateway id. The first is the default. */
export const chatModels = [
  { id: "anthropic/claude-opus-5.6", name: "Opus 5.6" },
  { id: "anthropic/claude-sonnet-5.6", name: "Sonnet 5.6" },
  { id: "anthropic/claude-haiku-5.5", name: "Haiku 5.5" },
  { id: "openai/gpt-6.3-astra", name: "GPT-6.3 Astra" },
  { id: "openai/gpt-6.2-sol", name: "GPT-6.2 Sol" },
  { id: "openai/gpt-6.1-terra", name: "GPT-6.1 Terra" },
  { id: "google/gemini-4-neon", name: "Gemini 4 Neon" },
  { id: "moonshotai/kimi-k3.1-pro", name: "Kimi K3.1 Pro" },
  { id: "zai/glm-5.4", name: "GLM 5.4" },
] as const;

export type ChatModelId = (typeof chatModels)[number]["id"];
export const chatModelIds = chatModels.map(({ id }) => id);
export const defaultChatModel: ChatModelId = chatModels[0].id;

/** Body of `POST /api/v1/tasks/:taskId/messages`. The server owns history. */
export type SendMessageBody = { message: MokuMessage; model?: ChatModelId };
