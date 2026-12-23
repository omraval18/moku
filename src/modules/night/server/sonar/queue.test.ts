import { expect, it } from "vitest";
import type { SonarIssue } from "../../contract";
import { newJobs } from "./queue";

const issue = (file: string, more: Partial<SonarIssue> = {}): SonarIssue => ({
  key: `${file}-${more.line ?? 1}`,
  rule: "ts:S1",
  file,
  line: 1,
  message: "Fix this",
  type: "CODE_SMELL",
  severity: "MAJOR",
  ...more,
});

const files = [
  "src/cart.ts",
  "src/cart.test.ts",
  "src/date.ts",
  "src/bare.ts",
  "src/signIn.ts",
  "tests/date.spec.ts",
];

it("makes one ordered job per file and leaves sensitive files to a person", () => {
  const issues = [
    issue("src/cart.ts", { line: 1 }),
    issue("src/cart.ts", { line: 2 }),
    issue("src/cart.ts", { line: 3 }),
    issue("src/cart.ts", { line: 4 }),
    issue("src/date.ts"),
    issue("src/bare.ts"),
    issue("src/signIn.ts", { type: "BUG" }),
    issue("src/cart.test.ts", { type: "BUG" }),
  ];
  const context = {
    files,
    existing: [],
    labelled: ["Please fix src/date.ts."],
  };

  const jobs = newJobs(issues, context);

  expect(jobs.map((job) => [job.file, job.state])).toEqual([
    ["src/date.ts", "queued"],
    ["src/signIn.ts", "needs_you"],
    ["src/cart.ts", "queued"],
  ]);
  expect(jobs[2].issues).toHaveLength(3);
  expect(newJobs(issues, { ...context, existing: jobs })).toEqual([]);
});
