import { readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "vitest";
import { jsonFile } from "./json-file";

const dataDir = () => process.env.MOKU_DATA_DIR as string;

test("a missing file reads as empty", async () => {
  expect(await jsonFile(["list"], []).read()).toEqual([]);
});

test("concurrent updates through separate handles all survive", async () => {
  const numbers = Array.from({ length: 50 }, (_, index) => index);
  await Promise.all(
    numbers.map((number) =>
      jsonFile<number[]>(["list"], []).update((all) => [...all, number]),
    ),
  );
  expect(await jsonFile(["list"], []).read()).toEqual(numbers);
  expect(await readdir(dataDir())).toEqual(["list.json"]);
});

test("a failed update keeps the old data and does not block the next one", async () => {
  const list = jsonFile<number[]>(["list"], []);
  await list.update(() => [1]);
  const failed = list.update(() => {
    throw new Error("no");
  });
  const next = list.update((all) => [...all, 2]);
  await expect(failed).rejects.toThrow("no");
  expect(await next).toEqual([1, 2]);
});

test("a damaged file is reported, not replaced", async () => {
  await writeFile(path.join(dataDir(), "list.json"), "[1,");
  await expect(
    jsonFile<number[]>(["list"], []).update(() => []),
  ).rejects.toThrow(SyntaxError);
});

test.each([
  "..",
  "../secret",
  "a/b",
  "a.b",
  "",
  "a\0",
])("refuses %j as a file name", (id) => {
  expect(() => jsonFile(["messages", id], [])).toThrow("Invalid id");
});
