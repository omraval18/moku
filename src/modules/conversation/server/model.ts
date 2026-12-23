import "server-only";
import type { LanguageModel } from "ai";
import { listModels } from "@/modules/accounts/server";
import { AppError } from "@/shared/server";
import type { ChatModel } from "../contract";
import { type Desk, planModel } from "./plan-model";

/** The plan that answers when an agent has no model of its own. */
export const planOf = async (asked?: ChatModel) =>
  asked?.provider ?? (await listModels())[0]?.provider;

/** The asked model, or the first one, if a connected plan offers it. */
export async function chatModel(
  asked?: ChatModel,
  desk: Desk = { packs: [] },
): Promise<LanguageModel> {
  const models = await listModels();
  if (!models.length) {
    throw new AppError(
      "model_not_configured",
      "Connect a plan in Plans to chat",
    );
  }
  const model = asked
    ? models.find((m) => m.provider === asked.provider && m.id === asked.id)
    : models[0];
  if (!model) {
    throw new AppError(
      "invalid_request",
      "Your connected plans don't offer this model. Choose another one.",
    );
  }
  return planModel(model, desk);
}
