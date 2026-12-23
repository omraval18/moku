import { mkdir, readdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { projectSchema } from "../src/modules/projects/contract.ts";
import { type Job, taskSchema } from "../src/modules/tasks/contract.ts";
import { sampleProjects } from "./sample-data/index.ts";
import type { SampleTask } from "./sample-data/types.ts";

const root = path.resolve(process.env.MOKU_DATA_DIR || ".data");
const now = Date.now();
const minutesAgo = (minutes: number) =>
  new Date(now - Math.round(minutes * 60_000)).toISOString();

const existing = await readdir(root).catch(() => []);
if (existing.length > 0 && !process.argv.includes("--force")) {
  console.error(`${root} already has data. Use --force to replace it.`);
  process.exit(1);
}

const projects = sampleProjects.map((project) =>
  projectSchema.parse({ ...project, createdAt: minutesAgo(60 * 24 * 30) }),
);
const tasks = sampleProjects.flatMap((project) =>
  project.tasks.map((task) => toTask(project.id, task)),
);

await rm(path.join(root, "messages"), { recursive: true, force: true });
await mkdir(path.join(root, "messages"), { recursive: true });
await save("projects.json", projects);
await save("tasks.json", tasks);
for (const task of sampleProjects.flatMap((project) => project.tasks)) {
  await save(`messages/${task.id}.json`, toMessages(task));
}
console.log(
  `Seeded ${projects.length} projects and ${tasks.length} tasks in ${root}`,
);

function toTask(projectId: string, { ago, settled, ...sample }: SampleTask) {
  const minutes = ago * 60;
  return taskSchema.parse({
    unread: false,
    ...sample,
    projectId,
    preview: sample.turns.at(-1)?.[1].replaceAll("`", "") ?? "",
    settledAt: settled ? minutesAgo(minutes - 5) : null,
    job: sample.job ? toJob(sample.job) : null,
    createdAt: minutesAgo(minutes + 45),
    updatedAt: minutesAgo(minutes),
  });
}

function toJob(job: NonNullable<SampleTask["job"]>): Job {
  const branch = `moku/${path.parse(job.file).name}`;
  return { step: null, try: 1, branch, pr: null, lastError: null, ...job };
}

function toMessages({ id, ago, turns }: SampleTask) {
  return turns.map(([role, text], index) => {
    const minutes = ago * 60 + 2 * (turns.length - 1 - index);
    return {
      id: `${id}-message-${index + 1}`,
      role,
      metadata: { createdAt: minutesAgo(minutes) },
      parts: [{ type: "text", text }],
    };
  });
}

function save(file: string, value: unknown) {
  return writeFile(path.join(root, file), JSON.stringify(value, null, 2));
}
