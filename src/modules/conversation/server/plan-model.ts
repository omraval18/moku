import "server-only";
import type { LanguageModel } from "ai";
import type { SkillPack } from "@/modules/agents/server";
import type { ChatModel } from "../contract";
import type { AgentEvent } from "./agent-events";
import { runAgent } from "./run-agent";

type Model = Extract<LanguageModel, { specificationVersion: "v4" }>;
type CallOptions = Parameters<Model["doStream"]>[0];
type Stream = Awaited<ReturnType<Model["doStream"]>>["stream"];
type Part = Stream extends ReadableStream<infer P> ? P : never;

/** What an agent finds where it works. */
export type Desk = {
  packs: SkillPack[];
  /** The folder with the project's code, when Moku has it. */
  code?: string;
  /** Whether it may change that code and run commands there. */
  canWrite?: boolean;
};

/**
 * An AI SDK model that works on the user's own plan, through that plan's agent
 * program. The program runs the tools itself and tells about each one.
 */
export const planModel = (model: ChatModel, desk: Desk): Model => ({
  specificationVersion: "v4",
  provider: model.provider,
  modelId: model.id,
  supportedUrls: {},
  doGenerate: () => Promise.reject(new Error("Chat only streams")),
  doStream: async (options) => ({
    stream: streamOf(answer(model, desk, options)),
  }),
});

async function* answer(
  model: ChatModel,
  desk: Desk,
  { prompt, abortSignal }: CallOptions,
): AsyncGenerator<Part> {
  yield { type: "stream-start", warnings: [] };
  let usage = { input: 0, output: 0 };
  let isUnfinished = false;
  /** A text or a thought runs until something else comes. */
  let open: { type: "text" | "reasoning"; id: string } | undefined;
  let count = 0;
  const close = (): Part[] => {
    const parts: Part[] = open ? [{ ...open, type: `${open.type}-end` }] : [];
    open = undefined;
    return parts;
  };
  const write = (type: "text" | "reasoning", delta: string): Part[] => {
    const parts = open?.type === type ? [] : close();
    if (!open) {
      open = { type, id: String(count++) };
      parts.push({ type: `${type}-start`, id: open.id });
    }
    return [...parts, { type: `${type}-delta`, id: open.id, delta }];
  };
  const partsOf = (event: AgentEvent): Part[] => {
    switch (event.type) {
      case "turn":
        return close();
      case "text":
        return write("text", event.text);
      case "thought":
        return write("reasoning", event.text);
      case "unfinished":
        isUnfinished = true;
        return [];
      case "usage":
        usage = event;
        return [];
      case "call":
        return [
          ...close(),
          {
            type: "tool-call",
            toolCallId: event.id,
            toolName: event.name,
            input: JSON.stringify(event.input),
            providerExecuted: true,
            dynamic: true,
          },
        ];
      case "result":
        return [
          ...close(),
          {
            type: "tool-result",
            toolCallId: event.id,
            toolName: event.name,
            result: JSON.parse(JSON.stringify(event.result)),
            dynamic: true,
          },
        ];
    }
  };
  for await (const event of runAgent(model, desk, prompt, abortSignal)) {
    yield* partsOf(event);
  }
  yield* close();
  yield {
    type: "finish",
    // `act` lets the agent go on after this.
    finishReason: {
      unified: isUnfinished ? "length" : "stop",
      raw: undefined,
    },
    usage: {
      inputTokens: {
        total: usage.input,
        noCache: undefined,
        cacheRead: undefined,
        cacheWrite: undefined,
      },
      outputTokens: {
        total: usage.output,
        text: undefined,
        reasoning: undefined,
      },
    },
  };
}

function streamOf(parts: AsyncGenerator<Part>): Stream {
  return new ReadableStream<Part>({
    async pull(controller) {
      try {
        const { done, value } = await parts.next();
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (error) {
        controller.error(error);
      }
    },
    async cancel() {
      await parts.return(undefined);
    },
  });
}
