import "server-only";
import { spawn } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { createInterface } from "node:readline";
import type { LanguageModel } from "ai";
import { addPacks, type SkillPack } from "@/modules/agents/server";
import type { ChatModel } from "../contract";
import { files, readEvent, runFor } from "./agent-run";
import { toPrompt } from "./transcript";

type Model = Extract<LanguageModel, { specificationVersion: "v4" }>;
type CallOptions = Parameters<Model["doStream"]>[0];
type Stream = Awaited<ReturnType<Model["doStream"]>>["stream"];
type Part = Stream extends ReadableStream<infer P> ? P : never;

/** What an agent finds where it works. */
export type Desk = {
  packs: SkillPack[];
  /** The folder with the project's code, when Moku has it. */
  code?: string;
};

/**
 * An AI SDK model that answers on the user's own plan, through that plan's
 * agent program. It can read what is on its desk and nothing else.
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
  { provider, id }: ChatModel,
  { packs, code }: Desk,
  { prompt, abortSignal }: CallOptions,
): AsyncGenerator<Part> {
  const { instructions, text } = toPrompt(prompt);
  const folder = await mkdtemp(path.join(tmpdir(), "moku-chat-"));
  try {
    // Without code, a folder of its own: no repo and no instructions in reach.
    const cwd = code ?? path.join(folder, "empty");
    await mkdir(cwd, { recursive: true });
    await addPacks(cwd, packs);
    const run = runFor(provider, {
      model: id,
      folder,
      instructions,
      packs,
      hasCode: Boolean(code),
    });
    await writeFile(files(folder).instructions, run.instructions);
    await writeFile(files(folder).prompt, text);
    const child = spawn(run.command, run.args, {
      cwd,
      env: run.env,
      signal: abortSignal,
      stdio: ["ignore", "pipe", "pipe"],
    });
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

    yield { type: "stream-start", warnings: [] };
    yield { type: "text-start", id: "answer" };
    let usage = { input: 0, output: 0 };
    for await (const line of createInterface({ input: child.stdout })) {
      if (!line.trim()) continue;
      const event = readEvent(line);
      if (event?.type === "text") {
        yield { type: "text-delta", id: "answer", delta: event.text };
      }
      if (event?.type === "usage") usage = event;
    }
    const exit = await ended;
    if (exit !== 0) {
      throw new Error(`${run.command} exit ${exit}: ${stderr.trim()}`);
    }
    yield { type: "text-end", id: "answer" };
    yield {
      type: "finish",
      finishReason: { unified: "stop", raw: undefined },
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
  } finally {
    await rm(folder, { recursive: true, force: true });
  }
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
