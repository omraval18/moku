import { expect, test } from "vitest";
import { projectColors } from "../contract";
import { createProject, listProjects } from ".";

test("gives every color once before it starts over", async () => {
  await createProject({ name: "First", repo: "org/first", avatar: "orange" });
  for (let index = 0; index < projectColors.length; index++) {
    await createProject({ name: "App", repo: `org/app-${index}` });
  }
  const colors = (await listProjects()).map(({ avatar }) => avatar);
  expect(colors.slice(0, 3)).toEqual(["orange", "blue", "purple"]);
  expect(new Set(colors).size).toBe(projectColors.length);
  expect(colors.at(-1)).toBe("blue");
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
