import "server-only";
import { type ModelMessage, smoothStream, streamText } from "ai";
import { nightProvider } from "@/modules/accounts/contract";
import type { CrewMember } from "@/modules/agents/server";
import type { ChatModel, Step } from "../contract";
import type { ToolResult } from "./agent-events";
import { chatModel } from "./model";
import type { Desk } from "./plan-model";
import { endStep, startStep } from "./steps";

/** What comes from an agent while it works, in order. */
export type Said =
  | { type: "text"; delta: string }
  | { type: "thought"; heading: string }
  | { type: "step"; id: string; step: Step }
  /** It ran out of time or steps, or its program broke off. */
  | { type: "unfinished" };

type Call = {
  agent: CrewMember;
  /** The model picked in the chat. The agent's own one wins over it. */
  model?: ChatModel;
  desk?: Omit<Desk, "packs">;
  instructions: string;
  messages: ModelMessage[];
  signal: AbortSignal;
};

export const modelFor = (
  { model: own, packs }: CrewMember,
  model?: ChatModel,
  desk?: Omit<Desk, "packs">,
) =>
  chatModel(own ? { provider: nightProvider, id: own } : model, {
    packs,
    ...desk,
  });

export async function* say(call: Call): AsyncGenerator<Said> {
  const { stream } = streamText({
    model: await modelFor(call.agent, call.model, call.desk),
    instructions: call.instructions,
    messages: call.messages,
    abortSignal: call.signal,
    // ChatGPT sends its text in bursts. This spreads the words out.
    experimental_transform: smoothStream(),
    // Thrown below instead, where the caller can handle it.
    onError: () => {},
  });
  const running = new Map<string, Step>();
  let thinking = "";
  /** Two texts in a row are two paragraphs. */
  let isAfterText = false;
  for await (const part of stream) {
    switch (part.type) {
      case "text-start":
        if (isAfterText) yield { type: "text", delta: "\n\n" };
        isAfterText = true;
        break;
      case "text-delta":
        yield { type: "text", delta: part.text };
        break;
      case "reasoning-start":
        thinking = "";
        break;
      case "reasoning-delta": {
        thinking += part.text;
        // The plan shows only the headings of what the model thinks.
        const heading = thinking.match(/\*\*([^*\n]+)\*\*\s*$/)?.[1];
        if (heading) yield { type: "thought", heading };
        break;
      }
      case "tool-call": {
        isAfterText = false;
        const step = startStep(part.toolName, part.input as object as never);
        running.set(part.toolCallId, step);
        yield { type: "step", id: part.toolCallId, step };
        break;
      }
      case "tool-result": {
        const step = running.get(part.toolCallId);
        if (!step) break;
        const ended = endStep(step, part.output as ToolResult);
        yield { type: "step", id: part.toolCallId, step: ended };
        break;
      }
      case "finish":
        if (part.finishReason === "length") yield { type: "unfinished" };
        break;
      case "error":
        throw part.error;
    }
  }
}
