import "server-only";
import { AppError } from "@/shared/server";

const defaultModel = "anthropic/claude-opus-5.6";

/** The AI Gateway model id. The AI SDK reads the credentials itself. */
export function chatModel(): string {
  if (!process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    throw new AppError(
      "model_not_configured",
      "Set AI_GATEWAY_API_KEY in .env.local and restart Moku to chat",
    );
  }
  return process.env.MOKU_MODEL || defaultModel;
}
