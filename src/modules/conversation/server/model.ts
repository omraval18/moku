import "server-only";
import { AppError } from "@/shared/server";
import type { ChatModelId } from "../contract";

/** Checks that the AI Gateway can be used. The AI SDK reads the credentials itself. */
export function chatModel(id: ChatModelId): string {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    throw new AppError(
      "model_not_configured",
      "Set AI_GATEWAY_API_KEY in .env.local and restart Moku to chat",
    );
  }
  return id;
}
