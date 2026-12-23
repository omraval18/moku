import "server-only";
import type { LanguageModel } from "ai";
import { listModels } from "@/modules/accounts/server";
import type { SkillPack } from "@/modules/agents/server";
import { AppError } from "@/shared/server";
import type { ChatModel } from "../contract";
import { planModel } from "./plan-model";

/** The asked model, or the first one, if a connected plan offers it. */
export async function chatModel(
  asked?: ChatModel,
  packs: SkillPack[] = [],
): Promise<LanguageModel> {
  const models = await listModels();
  if (!models.length) {
    throw new AppError(
      "model_not_configured",
      "Connect ChatGPT in Plans to chat",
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
  return planModel(model, packs);
}
