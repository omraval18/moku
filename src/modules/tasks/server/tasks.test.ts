import { afterEach, expect, test, vi } from "vitest";
import { createProject } from "@/modules/projects/server";
import { createTask, listTasks, recordActivity, updateTask } from ".";

afterEach(() => vi.useRealTimers());

async function twoTasks() {
  const project = await createProject({ name: "App", repo: "org/app" });
  const input = { projectId: project.id };
  vi.useFakeTimers({ toFake: ["Date"], now: 1_000 });
  const first = await createTask({ ...input, title: "First" });
  vi.setSystemTime(2_000);
  const second = await createTask({ ...input, title: "Second" });
  vi.setSystemTime(3_000);
  return { first, second };
}

const titles = async () => (await listTasks()).map(({ title }) => title);

test("a task needs a known project", async () => {
  await expect(
    createTask({ projectId: "nope", title: "Lost" }),
  ).rejects.toMatchObject({ code: "not_found" });
  expect(await listTasks()).toEqual([]);
});

test("only activity moves a task to the top", async () => {
  const { first } = await twoTasks();
  await updateTask(first.id, { unread: true, settled: true });
  expect(await titles()).toEqual(["Second", "First"]);
  await recordActivity(first.id, { preview: "Hi", unread: false });
  expect(await titles()).toEqual(["First", "Second"]);
});

test("settling keeps the first time and can be undone", async () => {
  const { first } = await twoTasks();
  const settled = await updateTask(first.id, { settled: true });
  vi.setSystemTime(9_000);
  const again = await updateTask(first.id, { settled: true, title: "New" });
  expect(again).toMatchObject({ settledAt: settled.settledAt, title: "New" });
  expect(await updateTask(first.id, { settled: false })).toMatchObject({
    settledAt: null,
  });
});
