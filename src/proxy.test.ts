import { afterEach, expect, test, vi } from "vitest";
import { proxy } from "./proxy";

const statusFor = (login?: string) =>
  proxy(
    new Request("https://moku.test/api/v1/tasks", {
      headers: login ? { authorization: `Basic ${btoa(login)}` } : {},
    }),
  ).status;

afterEach(() => vi.unstubAllEnvs());

test("asks for the password", () => {
  vi.stubEnv("MOKU_PASSWORD", "a:b c");
  expect(statusFor()).toBe(401);
  expect(statusFor("me:wrong")).toBe(401);
  expect(statusFor("me:a:b c")).toBe(200);
});

test("stays shut in production without a password", () => {
  vi.stubEnv("MOKU_PASSWORD", "");
  expect(statusFor()).toBe(200);
  vi.stubEnv("NODE_ENV", "production");
  expect(statusFor()).toBe(503);
});
