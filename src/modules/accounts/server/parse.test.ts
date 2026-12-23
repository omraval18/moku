import { expect, test } from "vitest";
import { parseDeviceLogin, parseGrokModels, parseLinkLogin } from "./parse";

const output = (url: string) =>
  `sign in to ChatGPT\n  1. open this page   ${url}\n  2. enter this code  ABCD-12345\n`;

test("reads the page and code, and waits for a complete line", () => {
  const url = "https://auth.openai.com/codex/device";
  expect(parseDeviceLogin(output(url))).toEqual({ url, code: "ABCD-12345" });
  expect(parseDeviceLogin(output(url).slice(0, -3))).toBeNull();
});

test.each([
  "http://auth.openai.com/codex/device",
  "https://openai.com.evil.test/device",
  "https://evilopenai.com/device",
  "https://openai.com@evil.test/device",
])("refuses %s", (url) => {
  expect(parseDeviceLogin(output(url))).toBeNull();
});

test("reads Grok Build's page, which has no code, and its models", () => {
  const url = "https://cursor.com/api/auth/login?challenge=a%26uuid%3Db";
  const page = `Open this URL in a browser to sign in:\n\n  ${url}\n\nWaiting`;
  expect(parseLinkLogin(page)).toEqual({ url, code: null });
  expect(parseLinkLogin(page.replace("cursor.com", "cursor.evil"))).toBeNull();
  const list =
    "You are logged in.\n\nAvailable models:\n  - default\n  - grok-4.6\n  * grok-4.7 (default)\n";
  expect(parseGrokModels(list)).toEqual(["grok-4.7", "grok-4.6"]);
});
