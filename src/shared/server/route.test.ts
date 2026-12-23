import { afterEach, expect, test, vi } from "vitest";
import { z } from "zod";
import { AppError } from "./errors";
import { route } from "./route";

const context = { params: Promise.resolve({}) };
const post = (body: string) =>
  new Request("http://moku.test", { method: "POST", body });

afterEach(() => vi.restoreAllMocks());

test("rejects malformed JSON and input that fails the schema", async () => {
  const run = vi.fn();
  const handler = route({ body: z.object({ name: z.string() }) }, run);
  for (const body of ["{", '{"name":1}']) {
    const response = await handler(post(body), context);
    expect(response.status).toBe(400);
    expect((await response.json()).error.code).toBe("invalid_request");
  }
  expect(run).not.toHaveBeenCalled();
});

test("maps expected errors and hides unexpected ones", async () => {
  vi.spyOn(console, "error").mockImplementation(() => {});
  const failWith = async (error: Error) => {
    const response = await route({}, () => Promise.reject(error))(
      post(""),
      context,
    );
    return [response.status, await response.text()];
  };
  expect(await failWith(new AppError("conflict", "Taken"))).toEqual([
    409,
    '{"error":{"code":"conflict","message":"Taken"}}',
  ]);
  expect(await failWith(new Error("key sk-123 at /home/me"))).toEqual([
    500,
    '{"error":{"code":"internal","message":"Something went wrong"}}',
  ]);
});
