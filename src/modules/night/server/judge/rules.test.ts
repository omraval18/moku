import { expect, test } from "vitest";
import { checkDiff } from "./rules";

const change = (path: string, ...lines: string[]) =>
  [`diff --git a/${path} b/${path}`, "@@ -1 +1 @@", ...lines].join("\n");

test("the target and its test pass", () => {
  const diff = [
    change("src/a/sum.ts", "-old", "+new"),
    change("src/a/__tests__/sum.test.ts", "+it('adds', () => {})"),
  ].join("\n");
  expect(checkDiff("src/a/sum.ts", diff)).toEqual([]);
});

test.each([
  ["no diff", ""],
  ["another file", change("package.json", "+x")],
  ["another module's test", change("src/b/sum.test.ts", "+x")],
  ["too many lines", change("src/a/sum.ts", ...Array(81).fill("+x"))],
  ["NOSONAR", change("src/a/sum.ts", "+x // NOSONAR")],
  ["ts-ignore", change("src/a/sum.ts", "+// @ts-ignore")],
  ["a skipped test", change("src/a/sum.test.ts", "+it.skip('adds')")],
  ["a removed test", change("src/a/sum.test.ts", "-it('adds', () => {})")],
])("rejects %s", (_, diff) => {
  expect(checkDiff("src/a/sum.ts", diff)).not.toEqual([]);
});
