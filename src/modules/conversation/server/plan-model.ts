import "server-only";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import type { LanguageModel } from "ai";
import { tirionEnv } from "@/modules/accounts/server";
import { type SkillPack, writePacks } from "@/modules/agents/server";
import type { ChatModel } from "../contract";
import { toPrompt } from "./transcript";

type Model = Extract<LanguageModel, { specificationVersion: "v4" }>;
type CallOptions = Parameters<Model["doStream"]>[0];
type Stream = Awaited<ReturnType<Model["doStream"]>>["stream"];
type Part = Stream extends ReadableStream<infer P> ? P : never;

const seconds = 180;

/**
 * An AI SDK model that answers on the user's own plan, through Tirion. It can
 * open the given skills and nothing else.
 */
export const planModel = (
  { provider, id }: ChatModel,
  packs: SkillPack[],
): Model => ({
  specificationVersion: "v4",
  provider,
  modelId: id,
  supportedUrls: {},
  doGenerate: () => Promise.reject(new Error("Chat only streams")),
  doStream: async (options) => ({
    stream: streamOf(answer(provider, id, packs, options)),
  }),
});

async function* answer(
  provider: string,
  id: string,
  packs: SkillPack[],
  { prompt, abortSignal }: CallOptions,
): AsyncGenerator<Part> {
  const { instructions, text } = toPrompt(prompt);
  const folder = await mkdtemp(path.join(tmpdir(), "moku-chat-"));
  try {
    const file = path.join(folder, "instructions.txt");
    await writeFile(file, instructions);
    // A folder of its own, so no repo and no repo instructions are in reach.
    const cwd = path.join(folder, "empty");
    await mkdir(cwd);
    await writePacks(cwd, packs);
    const tools = packs.length
      ? ["--allow-tool", "load_skill", "--allow-tool", "read_slice"]
      : ["--deny-tool", "*"];
    const child = spawn(
      "tirion",
      [...argumentsFor(provider, id, file), ...tools],
      {
        cwd,
        env: tirionEnv(),
        signal: abortSignal,
      },
    );
    let stderr = "";
    child.stderr.on("data", (chunk) => {
      stderr = (stderr + chunk).slice(-2_000);
    });
    const ended = new Promise<number | null>((resolve, reject) => {
      child.on("error", reject);
      child.on("close", resolve);
    });
    // Awaited below. Until then a failure must not count as unhandled.
    ended.catch(() => {});
    child.stdin.on("error", () => {});
    child.stdin.end(text);

    yield { type: "stream-start", warnings: [] };
    yield { type: "text-start", id: "answer" };
    let usage = { input_tokens: 0, output_tokens: 0 };
    for await (const line of createInterface({ input: child.stdout })) {
      const event = JSON.parse(line);
      if (event.type === "text_delta") {
        yield { type: "text-delta", id: "answer", delta: event.data };
      }
      if (event.type === "completed") usage = event.data.cost ?? usage;
    }
    const code = await ended;
    if (code !== 0) throw new Error(`tirion exit ${code}: ${stderr.trim()}`);
    yield { type: "text-end", id: "answer" };
    yield {
      type: "finish",
      finishReason: { unified: "stop", raw: undefined },
      usage: {
        inputTokens: {
          total: usage.input_tokens,
          noCache: undefined,
          cacheRead: undefined,
          cacheWrite: undefined,
        },
        outputTokens: {
          total: usage.output_tokens,
          text: undefined,
          reasoning: undefined,
        },
      },
    };
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
}

/** One answer, with the network, subagents and saved memory turned off. */
const argumentsFor = (provider: string, id: string, instructions: string) => [
  "--in-process",
  "--ephemeral",
  ...["--mode", "ask"],
  ...["--build-provider-profile", provider],
  ...["--build-base-model", id],
  ...["--access", "workspace"],
  ...["--prompt-permission-mode", "fail-on-ask"],
  "--allow-network=deny",
  "--no-subagents",
  "--no-memory-auto-save",
  ...["--timeout", String(seconds)],
  ...["--instructions-file", instructions],
  ...["--format", "jsonl"],
  ...["--prompt", "-"],
];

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
