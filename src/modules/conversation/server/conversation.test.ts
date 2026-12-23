import { readdir } from "node:fs/promises";
import path from "node:path";
import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";
import { beforeEach, expect, test, vi } from "vitest";
import { createProject } from "@/modules/projects/server";
import { createTask, getTask } from "@/modules/tasks/server";
import { defaultChatModel } from "../contract";
import { deleteConversation, listMessages, sendMessage } from ".";
import { chatModel } from "./model";
import { textOf } from "./preview";

vi.mock("./model");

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
  vi.mocked(chatModel).mockReturnValue(model as never);
  return model;
}

const question = (id: string, text = "Why?") => ({
  id,
  role: "user" as const,
  parts: [{ type: "text" as const, text }],
});

let taskId: string;
const ask = (id: string, signal = new AbortController().signal) =>
  sendMessage(
    taskId,
    { message: question(id), model: defaultChatModel },
    signal,
  );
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
  const stop = new AbortController();
  const reader = (await ask("q1", stop.signal)).body?.getReader();
  const decoder = new TextDecoder();
  for (let seen = ""; !seen.includes("two "); ) {
    seen += decoder.decode((await reader?.read())?.value);
  }
  stop.abort();
  await reader?.cancel();
  await vi.waitFor(async () => expect(await texts()).toHaveLength(2));
  expect((await texts())[1]).toMatch(/^One two (three )?$/);
  expect((await listMessages(taskId))[1].parts.at(-1)).toMatchObject({
    state: "done",
  });
  expect((await getTask(taskId)).unread).toBe(false);
});

test("a disconnect alone does not lose the reply", async () => {
  answerWith(["One ", "two"], 10);
  await (await ask("q1")).body?.cancel();
  await vi.waitFor(async () =>
    expect(await texts()).toEqual(["Why?", "One two"]),
  );
});

test("a provider error reaches the client without its details", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const model = new MockLanguageModelV4({
    doStream: () => Promise.reject(new Error("bad key sk-123")),
  });
  vi.mocked(chatModel).mockReturnValue(model as never);
  const body = await (await ask("q1")).text();
  expect(body).toContain('"type":"error"');
  expect(body).not.toContain("sk-123");
  expect(await texts()).toEqual(["Why?"]);
});

test("without a key nothing is stored", async () => {
  const { chatModel: real } =
    await vi.importActual<typeof import("./model")>("./model");
  vi.stubEnv("AI_GATEWAY_API_KEY", "");
  vi.stubEnv("VERCEL_OIDC_TOKEN", "");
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
