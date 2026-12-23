import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { expect, test, vi } from "vitest";
import { openPull } from "@/modules/github/server";
import type { Project } from "@/modules/projects/contract";
import type { Task } from "@/modules/tasks/contract";
import { changesOf, publishChanges } from "./changes";
import { codeFor } from "./code";
import { git, gitFor } from "./git";
import { copyPushed, pushedWork } from "./pushed";
import { storeOf } from "./snapshot";
import {
  commitWork,
  openWorkspace,
  removeWorkspace,
  workspaceFolder,
} from "./workspace";

vi.mock("./code");
vi.mock("@/modules/github/server");
vi.mock("./git", async (original) => {
  const real = await original<typeof import("./git")>();
  return { ...real, gitFor: vi.fn() };
});

const project = { id: "p1", repo: "org/app" } as Project;
const task = { id: "TASK000001", title: "Write a nice README!" } as Task;

/** Puts one commit into the project's store, as a download would. */
async function fillStore(files: Record<string, string>) {
  const source = await mkdtemp(path.join(tmpdir(), "moku-source-"));
  for (const [name, content] of Object.entries(files)) {
    await mkdir(path.dirname(path.join(source, name)), { recursive: true });
    await writeFile(path.join(source, name), content);
  }
  const at = ["-C", source, "-c", "user.name=a", "-c", "user.email=a@b"];
  await git("init", "-q", source);
  await git(...at, "add", "-A");
  await git(...at, "commit", "-q", "-m", "First");
  await git(...at, "commit", "-q", "--allow-empty", "-m", "Second");
  const commit = await git(...at, "rev-parse", "HEAD");
  await git("init", "-q", "--bare", storeOf(project.id));
  const url = `file://${source}`;
  const store = `--git-dir=${storeOf(project.id)}`;
  // Without the first commit, as Moku downloads it.
  await git(store, "fetch", "-q", "--depth=1", url, "HEAD");
  vi.mocked(gitFor).mockResolvedValue({ url, run: git, ask: git });
  vi.mocked(codeFor).mockResolvedValue({ commit, branch: "main" } as never);
  return source;
}

test("keeps a conversation's changes on a branch of its own", async () => {
  vi.stubEnv("MOKU_WORK_DIR", await mkdtemp(path.join(tmpdir(), "moku-work-")));
  const remote = await fillStore({
    "README.md": "Old\nSame\n",
    ".tirion/hooks.json": '{"hooks":{}}',
  });
  const folder = (await openWorkspace(project, task)) as string;
  // It could start programs outside the sandbox, so no agent finds it.
  expect(existsSync(path.join(folder, ".tirion"))).toBe(false);

  await writeFile(path.join(folder, "README.md"), "New\nSame\n");
  await mkdir(path.join(folder, "node_modules"));
  await writeFile(path.join(folder, "node_modules/x.js"), "x");
  await commitWork(task.id);
  const { files, branch, isPushed } = await changesOf(task.id);
  expect(files).toEqual([
    {
      path: "README.md",
      added: 1,
      removed: 1,
      patch: "@@ -1,2 +1,2 @@\n-Old\n+New\n Same",
    },
  ]);
  expect(branch).toBe("moku/write-a-nice-readme-000001");
  expect(isPushed).toBe(false);

  // A second reply goes on from there, also when the folder is gone.
  await rm(folder, { recursive: true });
  await openWorkspace(project, task);
  expect(await readFile(path.join(folder, "README.md"), "utf8")).toMatch("New");
  expect((await changesOf(task.id)).files).toHaveLength(1);

  vi.mocked(openPull).mockImplementation(async (_, __, push) => {
    await push();
    return { number: 7, url: "https://github.com/org/app/pull/7" };
  });
  const sent = await publishChanges(project, task);
  expect(sent).toMatchObject({ isPushed: true, pull: { number: 7 } });
  const log = ["log", "--format=%an: %s", branch as string];
  expect(await git("-C", remote, ...log)).toBe(
    "Moku: Update README.md\na: Second\na: First",
  );

  // A scanner compares exactly this commit with where the branch began.
  await writeFile(path.join(folder, "README.md"), "Newer\nSame\n");
  await commitWork(task.id);
  const copy = path.join(await mkdtemp(path.join(tmpdir(), "moku-copy-")), "c");
  await copyPushed(task.id, copy);
  expect(await readFile(path.join(copy, "README.md"), "utf8")).toMatch("New\n");
  expect(await git("-C", copy, "diff", "--stat", "main...HEAD")).toMatch(
    "1 file changed, 1 insertion(+), 1 deletion(-)",
  );
  expect((await pushedWork(task.id))?.commit).toBe(
    await git("-C", copy, "rev-parse", "HEAD"),
  );

  await removeWorkspace(task.id);
  expect(await workspaceFolder(task.id)).toBeNull();
  expect((await changesOf(task.id)).files).toEqual([]);
});
