import { readdir } from "node:fs/promises";
import path from "node:path";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { beforeEach, expect, test, vi } from "vitest";
import { listModels } from "@/modules/accounts/server";
import { createProject } from "@/modules/projects/server";
import { createTask, getTask } from "@/modules/tasks/server";
import {
  deleteConversation,
  joinReply,
  listMessages,
  listThreads,
  sendMessage,
  stopReply,
  stopThread,
} from ".";
import { chatModel } from "./model";
import { textOf } from "./preview";

vi.mock("./model");
vi.mock("@/modules/accounts/server");
vi.mock("@/modules/code/server", () => ({
  codeFor: async () => undefined,
  codeState: () => ({ state: "loading" }),
  workspaceFolder: async () => null,
  openWorkspace: async () => null,
  changesOf: async () => ({ files: [], pull: null }),
  removeWorkspace: async () => {},
}));

type DoStream = MockLanguageModelV4["doStream"];
type Chunk =
  Awaited<ReturnType<DoStream>>["stream"] extends ReadableStream<infer C>
    ? C
    : never;

const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: 0, cacheWrite: 0 },
  outputTokens: { total: 1, text: 1, reasoning: 0 },
};

function answerWith(words: string[], chunkDelayInMs = 0) {
  const chunks: Chunk[] = [
    { type: "stream-start", warnings: [] },
    { type: "text-start", id: "t" },
    ...words.map((delta) => ({ type: "text-delta" as const, id: "t", delta })),
    { type: "text-end", id: "t" },
    {
      type: "finish",
      finishReason: { unified: "stop", raw: undefined },
      usage,
    },
  ];
  const model = new MockLanguageModelV4({
    doStream: async ({ abortSignal }) => {
      const stream = simulateReadableStream({ chunks, chunkDelayInMs });
      const abort = new TransformStream<Chunk, Chunk>();
      stream.pipeTo(abort.writable, { signal: abortSignal }).catch(() => {});
      return { stream: abort.readable };
    },
  });
  vi.mocked(chatModel).mockResolvedValue(model);
  return model;
}

const question = (id: string, text = "Why?") => ({
  id,
  role: "user" as const,
  parts: [{ type: "text" as const, text }],
});

let taskId: string;
const ask = (id: string, text?: string) =>
  sendMessage(taskId, { message: question(id, text) }, "me");
const texts = async () => (await listMessages(taskId)).map(textOf);

beforeEach(async () => {
  const project = await createProject({ name: "App", repo: "org/app" });
  const task = await createTask({ projectId: project.id, title: "Fix it" });
  taskId = task.id;
});

test("streams a reply, stores both messages and updates the task", async () => {
  const model = answerWith(["**It** ", "leaks."]);
  const body = await (await ask("q1")).text();
  expect(body).toContain('"delta":"leaks."');
  expect(await texts()).toEqual(["Why?", "**It** leaks."]);
  expect(await getTask(taskId)).toMatchObject({
    preview: "It leaks.",
    unread: true,
  });
  expect(JSON.stringify(model.doStreamCalls[0].prompt)).toContain("org/app");
});

test("keeps the steps between the texts they happened between", async () => {
  const model = answerWith([]);
  const say = (id: string, delta: string): Chunk[] => [
    { type: "text-start", id },
    { type: "text-delta", id, delta },
    { type: "text-end", id },
  ];
  const call = { toolCallId: "c1", toolName: "shell", dynamic: true };
  const chunks: Chunk[] = [
    { type: "stream-start", warnings: [] },
    ...say("a", "I run it."),
    {
      ...call,
      type: "tool-call",
      input: '{"command":"npm test"}',
      providerExecuted: true,
    },
    {
      ...call,
      type: "tool-result",
      result: { status: "done", content: { stdout: "2 passed" } },
    },
    ...say("b", "It passes."),
    {
      type: "finish",
      finishReason: { unified: "stop", raw: undefined },
      usage,
    },
  ];
  model.doStream = async () => ({ stream: simulateReadableStream({ chunks }) });
  await (await ask("q1")).text();
  const [, reply] = await listMessages(taskId);
  expect(reply.parts).toMatchObject([
    { type: "text", text: "I run it." },
    {
      type: "data-step",
      data: { title: "npm test", state: "done", output: "2 passed" },
    },
    { type: "text", text: "It passes." },
  ]);
});

test("goes on by itself when a run was cut off", async () => {
  const model = answerWith([]);
  const run = (delta: string, unified: "length" | "stop") => ({
    stream: simulateReadableStream<Chunk>({
      chunks: [
        { type: "stream-start", warnings: [] },
        { type: "text-start", id: "t" },
        { type: "text-delta", id: "t", delta },
        { type: "text-end", id: "t" },
        { type: "finish", finishReason: { unified, raw: undefined }, usage },
      ],
    }),
  });
  const runs = [run("Half.", "length"), run(" All of it.", "stop")];
  const prompts: string[] = [];
  model.doStream = async ({ prompt }) => {
    prompts.push(JSON.stringify(prompt));
    return runs[prompts.length - 1];
  };
  await (await ask("q1")).text();
  expect(prompts).toHaveLength(2);
  expect(prompts[1]).toContain("cut off before you were done");
  expect(await texts()).toEqual(["Why?", "Half. All of it."]);
});

test("a retry replaces the reply and never repeats the question", async () => {
  answerWith(["First"]);
  await (await ask("q1")).text();
  answerWith(["Second"]);
  await (await ask("q1")).text();
  expect(await texts()).toEqual(["Why?", "Second"]);

  await (await ask("q2")).text();
  await expect(ask("q1")).rejects.toMatchObject({ code: "conflict" });
  expect(await texts()).toHaveLength(4);
});

test("stopping keeps what was written so far", async () => {
  answerWith(["One ", "two ", "three ", "four"], 40);
  const reader = (await ask("q1")).body?.getReader();
  const decoder = new TextDecoder();
  for (let seen = ""; !seen.includes("two "); ) {
    const { done, value } = (await reader?.read()) ?? { done: true };
    if (done) throw new Error(`Ended early: ${seen}`);
    seen += decoder.decode(value);
  }
  await stopReply(taskId);
  expect((await texts())[1]).toMatch(/^One two (three )?$/);
  expect((await listMessages(taskId))[1].parts.at(-1)).toMatchObject({
    state: "done",
  });
  expect((await getTask(taskId)).unread).toBe(false);
});

test("a page that comes back gets the whole running reply", async () => {
  const model = answerWith(["One ", "two ", "three"], 20);
  await (await ask("q1")).body?.cancel();
  const [joined, askedAgain] = await Promise.all([
    joinReply(taskId)?.text(),
    ask("q1").then((response) => response.text()),
  ]);
  expect(joined).toContain('"delta":"One "');
  expect(joined).toContain('"delta":"three"');
  expect(askedAgain).toBe(joined);
  expect(model.doStreamCalls).toHaveLength(1);
  expect(await texts()).toEqual(["Why?", "One two three"]);
  expect(joinReply(taskId)).toBeUndefined();
});

test("a second question waits for the first reply or its stop", async () => {
  answerWith(["One ", "two"], 40);
  const first = await ask("q1");
  await expect(ask("q2")).rejects.toMatchObject({ code: "conflict" });
  const stopped = stopReply(taskId);
  await (await ask("q2")).text();
  await Promise.all([stopped, first.text()]);
  expect((await texts()).at(-1)).toBe("One two");
});

test("a long conversation is summarised once", async () => {
  const long = "x".repeat(16_000);
  answerWith(["Fine"]);
  for (const id of ["q1", "q2", "q3"]) await (await ask(id, long)).text();
  const model = answerWith(["Short"]);
  for (const id of ["q4", "q5"]) await (await ask(id, long)).text();
  const prompts = model.doStreamCalls.map(({ prompt }) =>
    JSON.stringify(prompt),
  );
  expect(prompts).toHaveLength(3);
  expect(prompts[0]).toContain("Summarise a conversation");
  expect(prompts[1]).toContain("as data:\\nShort");
  expect(prompts[1].length).toBeLessThan(40_000);
  expect(await texts()).toHaveLength(10);
});

test("a provider error reaches the client without its details", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const model = new MockLanguageModelV4({
    doStream: () => Promise.reject(new Error("bad key sk-123")),
  });
  vi.mocked(chatModel).mockResolvedValue(model);
  const body = await (await ask("q1")).text();
  expect(body).toContain('"type":"error"');
  expect(body).not.toContain("sk-123");
  expect(await texts()).toEqual(["Why?"]);
});

test("without a connected plan nothing is stored", async () => {
  const { chatModel: real } =
    await vi.importActual<typeof import("./model")>("./model");
  vi.mocked(listModels).mockResolvedValue([]);
  vi.mocked(chatModel).mockImplementation(real);
  await expect(ask("q1")).rejects.toMatchObject({
    code: "model_not_configured",
  });
  expect(await texts()).toEqual([]);
});

test("deleting a task mid-reply leaves no messages behind", async () => {
  answerWith(["One ", "two"], 20);
  const response = await ask("q1");
  await deleteConversation(taskId);
  await response.text().catch(() => {});
  const folder = path.join(process.env.MOKU_DATA_DIR as string, "messages");
  expect(await readdir(folder)).toEqual([]);
});

/** Answers by who is asked. A held agent stays at work until released. */
function crew(main: string) {
  const hold = Promise.withResolvers<void>();
  const calls: string[] = [];
  const model = new MockLanguageModelV4({
    doStream: async ({ prompt, abortSignal }) => {
      const isFixer = JSON.stringify(prompt).includes("You are Fixer");
      calls.push(isFixer ? "Fixer" : "main");
      const delta = isFixer ? "Fixed." : main;
      const stream = new ReadableStream<Chunk>({
        async start(controller) {
          controller.enqueue({ type: "stream-start", warnings: [] });
          if (isFixer) {
            await Promise.race([
              hold.promise,
              new Promise((r) => abortSignal?.addEventListener("abort", r)),
            ]);
          }
          controller.enqueue({ type: "text-start", id: "t" });
          controller.enqueue({ type: "text-delta", id: "t", delta });
          controller.enqueue({ type: "text-end", id: "t" });
          controller.enqueue({
            type: "finish",
            finishReason: { unified: "stop", raw: undefined },
            usage,
          });
          controller.close();
        },
      });
      return { stream };
    },
  });
  vi.mocked(chatModel).mockResolvedValue(model);
  return { calls, release: () => hold.resolve() };
}

const handOver =
  'Fixer is on it. {"handoffs":[{"agent":"Fixer","task":"Fix it"}]}';
const states = async () =>
  (await listThreads(taskId)).threads.map(({ state }) => state);

test("the main reply ends while the thread still works", async () => {
  const { release } = crew(handOver);
  await (await ask("q1")).text();
  expect((await texts())[1]).toBe("Fixer is on it. ");
  expect((await listThreads(taskId)).isReplying).toBe(false);
  await vi.waitFor(async () => expect(await states()).toEqual(["working"]));
  const { threads } = await listThreads(taskId);
  await stopThread(taskId, threads[0].id);
  expect(await states()).toEqual(["stopped"]);
  release();
  // Stopped by the user, so the main agent has nothing to report.
  expect(await texts()).toHaveLength(2);
});

test("two writers never work at the same time", async () => {
  const { calls, release } = crew("unused");
  await (await ask("q1", "@Fixer one")).text();
  await (await ask("q2", "@Fixer two")).text();
  await vi.waitFor(async () =>
    expect(await states()).toEqual(["working", "queued"]),
  );
  expect(calls).toEqual(["Fixer"]);
  release();
  await vi.waitFor(async () =>
    expect(await states()).toEqual(["done", "done"]),
  );
});

test("one report per handoff, and no fourth round", async () => {
  const { calls, release } = crew(handOver);
  release();
  await (await ask("q1")).text();
  await vi.waitFor(async () => expect(await texts()).toHaveLength(5), 5_000);
  await new Promise((resolve) => setTimeout(resolve, 100));
  expect(await texts()).toHaveLength(5);
  expect(await states()).toEqual(["done", "done", "done"]);
  expect(calls.filter((name) => name === "main")).toHaveLength(4);
  expect((await texts()).at(-1)).not.toContain("handoffs");
});
