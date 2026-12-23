import { expect, test } from "vitest";
import { readEvent } from "./agent-events";
import { endStep, startStep } from "./steps";

/** Lines as Tirion 0.6 prints them. */
const run = (name: string, args: object, status: string, content: object) => {
  const call = readEvent(
    JSON.stringify({
      type: "tool_call_started",
      data: { call_id: "c", name, arguments: args },
    }),
  );
  const result = readEvent(
    JSON.stringify({
      type: "tool_call_completed",
      data: { call_id: "c", tool_name: name, status, content },
    }),
  );
  if (call?.type !== "call" || result?.type !== "result") throw new Error();
  return endStep(startStep(call.name, call.input), result.result);
};

test("an edit shows its lines, a command what it printed", () => {
  const operations = [
    { kind: "search_replace", path: "a.ts", search: "one", replace: "two\n3" },
    { kind: "create_file", path: "b.md", contents: "# Hi\n" },
  ];
  expect(run("apply_patch", { operations }, "Success", {})).toMatchObject({
    kind: "edit",
    title: "a.ts, b.md",
    state: "done",
    files: [
      { path: "a.ts", added: 2, removed: 1, patch: "-one\n+two\n+3" },
      { path: "b.md", added: 1, removed: 0, patch: "+# Hi" },
    ],
  });
  const printed = { stdout: "\u001b[31m1 failed\u001b[0m", exit_code: 1 };
  expect(run("shell", { command: "npm test" }, "Error", printed)).toMatchObject(
    { title: "npm test", state: "failed", output: "1 failed" },
  );
  expect(
    run("shell", { command: "curl x" }, "Denied", { reason: "No network" }),
  ).toMatchObject({ state: "denied", output: "No network" });
});
