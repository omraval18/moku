import { expect, test } from "vitest";
import { createProject, listProjects } from ".";

test("assigns unused avatars in order, then starts over", async () => {
  await createProject({ name: "First", repo: "org/first", avatar: "spooky" });
  for (let index = 0; index < 12; index++) {
    await createProject({ name: "App", repo: `org/app-${index}` });
  }
  const avatars = (await listProjects()).map(({ avatar }) => avatar);
  expect(avatars.slice(0, 4)).toEqual(["spooky", "bloom", "deps", "docs"]);
  expect(new Set(avatars.slice(0, 12)).size).toBe(12);
  expect(avatars[12]).toBe("bloom");
});

test("accepts a repo once, whatever its case, even in parallel", async () => {
  const results = await Promise.allSettled([
    createProject({ name: "A", repo: "org/app" }),
    createProject({ name: "B", repo: "Org/App" }),
  ]);
  expect(results.map(({ status }) => status)).toEqual([
    "fulfilled",
    "rejected",
  ]);
  expect(await listProjects()).toHaveLength(1);
});
