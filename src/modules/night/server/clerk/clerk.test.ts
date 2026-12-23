import { chmod, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { delimiter, join } from "node:path";
import { afterEach, expect, test, vi } from "vitest";
import type { NightJob } from "../../contract";
import { createJudge } from "../judge";
import { createWorktrees, git } from "../worktrees";
import { createClerk } from ".";

/** A `gh` that remembers the pull request and the comments in files. */
const fakeGh = `#!/usr/bin/env node
const fs = require("node:fs");
const [a, b] = process.argv.slice(2);
const log = __dirname + "/" + (b === "create" ? "prs" : "comments");
const read = (f) => fs.existsSync(f) ? fs.readFileSync(f, "utf8") : "";
if (b === "list") console.log(read(__dirname + "/prs") ? '[{"number":7,"state":"OPEN"}]' : "[]");
if (b === "create") { fs.appendFileSync(log, "pr\\n"); console.log("https://github.com/o/r/pull/7"); }
if (b === "comment") fs.appendFileSync(log, process.argv.at(-1) + "\\n");
if (a === "api") console.log(read(log));
`;

let tmp = "";
afterEach(async () => {
  vi.unstubAllEnvs();
  await rm(tmp, { recursive: true, force: true });
});

test("a repeated step adds no commit, PR or comment", async () => {
  tmp = await mkdtemp(join(tmpdir(), "moku-"));
  await writeFile(join(tmp, "gh"), fakeGh);
  await chmod(join(tmp, "gh"), 0o755);
  vi.stubEnv("PATH", `${tmp}${delimiter}${process.env.PATH}`);
  const author = { name: "Moku", email: "moku@example.com" };

  const repoDir = join(tmp, "repo");
  await git(tmp, "init", "-q", "--bare", "-b", "main", "origin.git");
  await git(tmp, "clone", "-q", "origin.git", "repo");
  await writeFile(join(repoDir, "sum.js"), "one\n");
  await git(repoDir, "add", "-A");
  await git(
    repoDir,
    ...["-c", "user.name=a", "-c", "user.email=a@b.c"],
    ...["commit", "-qm", "init"],
  );
  await git(repoDir, "push", "-q", "origin", "HEAD:main");

  const job = { id: "j1", file: "sum.js", issues: ["k"], try: 1 } as NightJob;
  Object.assign(job, { branch: "moku/j1", pr: null });
  const worktrees = createWorktrees({ repoDir, root: join(tmp, "trees") });
  const clerk = createClerk({ repo: "o/r", worktrees, author });

  const dir = await worktrees.prepare(job);
  await writeFile(join(dir, "sum.js"), "two\n");
  // A check that rewrites the fix and leaves junk must not reach the commit.
  const judge = createJudge({
    home: join(tmp, "home"),
    commands: [["sh", "-c", "echo bad > sum.js; echo x > junk"]],
  });
  expect(await judge.check(job, dir, await worktrees.diff(job))).toEqual([]);

  const first = await clerk.openPullRequest(job);
  expect(await clerk.openPullRequest(job)).toEqual(first);
  await clerk.finish({ ...job, pr: first.pr }, "proof");
  await clerk.finish({ ...job, pr: first.pr }, "proof");

  expect(await readFile(join(tmp, "prs"), "utf8")).toBe("pr\n");
  const comments = await readFile(join(tmp, "comments"), "utf8");
  expect(comments.match(/moku:j1:1/g)).toHaveLength(1);
  expect(await git(dir, "show", "HEAD:sum.js")).toBe("two\n");
  expect(await git(dir, "rev-list", "--count", "origin/main..HEAD")).toBe(
    "1\n",
  );

  // The next try starts from the last commit.
  await writeFile(join(dir, "sum.js"), "three\n");
  await worktrees.prepare(job);
  expect(await readFile(join(dir, "sum.js"), "utf8")).toBe("two\n");
  // Runs real git, which is slow on a busy machine.
}, 20_000);
