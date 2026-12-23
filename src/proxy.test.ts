import { NextRequest } from "next/server";
import { expect, test, vi } from "vitest";
import { login, signUp } from "@/modules/auth/server";
import { startSession } from "@/modules/auth/server/sessions";
import { proxy } from "./proxy";

const me = { name: "Me", email: "me@moku.test", password: "a long password" };

async function visit(path: string, token?: string) {
  const headers = token ? { cookie: `moku_session=${token}` } : undefined;
  const url = `https://moku.test${path}`;
  const response = await proxy(new NextRequest(url, { headers }));
  const to = response.headers.get("location");
  return to ? to.replace("https://moku.test", "") : response.status;
}

test("only someone with an account gets in", async () => {
  expect(await visit("/")).toBe("/signup");
  const user = await signUp(me);
  expect(await visit("/")).toBe("/login");
  expect(await visit("/t/1?a=b")).toBe("/login?next=%2Ft%2F1%3Fa%3Db");
  expect(await visit("/api/v1/tasks")).toBe(401);
  expect(await visit("/api/v1/authors")).toBe(401);
  expect(await visit("/login")).toBe(200);
  expect(await visit("/", "made-up")).toBe("/login");

  const token = await startSession(user.id);
  expect(await visit("/api/v1/tasks", token)).toBe(200);
  expect(await visit("/login", token)).toBe("/");
});

test("logging in needs the right password and allows ten tries", async () => {
  await signUp(me);
  await expect(signUp(me)).rejects.toMatchObject({ code: "conflict" });
  expect(await login(me)).toMatchObject({ name: "Me" });
  const guess = () => login({ ...me, password: "wrong" });
  for (let index = 0; index < 10; index++) {
    await expect(guess()).rejects.toMatchObject({ code: "unauthorized" });
  }
  await expect(login(me)).rejects.toMatchObject({ code: "rate_limited" });
});

test("a server takes no new account without its invite code", async () => {
  vi.stubEnv("NODE_ENV", "production");
  await expect(signUp(me)).rejects.toThrow("MOKU_INVITE_CODE");
  vi.stubEnv("MOKU_INVITE_CODE", "night-owl");
  await expect(signUp({ ...me, code: "x" })).rejects.toThrow("not right");
  expect(await signUp({ ...me, code: "night-owl" })).toMatchObject({
    email: me.email,
  });
  vi.unstubAllEnvs();
});
