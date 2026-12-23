import { expect, test } from "vitest";
import { parseDeviceLogin } from "./parse";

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
