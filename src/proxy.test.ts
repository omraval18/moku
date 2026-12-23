import { NextRequest } from "next/server";
import { beforeEach, expect, test, vi } from "vitest";
import { checkInvite } from "@/modules/auth/server/invite";
import { proxy } from "./proxy";

const auth = vi.hoisted(() => ({ hasUsers: vi.fn(), userOf: vi.fn() }));
vi.mock("@/modules/auth/server", () => auth);

beforeEach(() => vi.unstubAllEnvs());

async function visit(path: string) {
  const response = await proxy(new NextRequest(`https://moku.test${path}`));
  const to = response.headers.get("location");
  return to ? to.replace("https://moku.test", "") : response.status;
}

test("only someone with an account gets in", async () => {
  auth.userOf.mockResolvedValue(null);
  auth.hasUsers.mockResolvedValue(false);
  expect(await visit("/")).toBe("/signup");

  auth.hasUsers.mockResolvedValue(true);
  expect(await visit("/")).toBe("/login");
  expect(await visit("/t/1?a=b")).toBe("/login?next=%2Ft%2F1%3Fa%3Db");
  expect(await visit("/api/v1/tasks")).toBe(401);
  expect(await visit("/api/v1/authors")).toBe(401);
  expect(await visit("/login")).toBe(200);

  auth.userOf.mockResolvedValue({ id: "1", name: "Me", email: "me@moku.test" });
  expect(await visit("/api/v1/tasks")).toBe(200);
  expect(await visit("/login")).toBe("/");
});

test("a server takes no new account without its invite code", () => {
  expect(() => checkInvite(undefined)).not.toThrow();
  vi.stubEnv("NODE_ENV", "production");
  expect(() => checkInvite("x")).toThrow("MOKU_INVITE_CODE");
  vi.stubEnv("MOKU_INVITE_CODE", "night-owl");
  expect(() => checkInvite("x")).toThrow("not right");
  expect(() => checkInvite(undefined)).toThrow("not right");
  expect(() => checkInvite("night-owl")).not.toThrow();
});
