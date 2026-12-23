import "server-only";
import { mkdir, readFile, rename, writeFile } from "node:fs/promises";
import path from "node:path";
import type { AgentWorkflowCheckpoint } from "@future-agi/omega-core/workflow";
import { z } from "zod";
import {
  type Night,
  type NightJob,
  nightJobSchema,
  nightSchema,
} from "@/modules/night/contract";

const queueSchema = z.array(nightJobSchema);

const checkpointName = (job: NightJob) =>
  `ck/${job.id.replace(/[^\w.-]/g, "_")}-${job.try}.json`;

/** The files in `state/`. Only the engine writes them, one step at a time. */
export function createStore(root = process.env.MOKU_STATE_DIR || "state") {
  async function read(name: string): Promise<unknown> {
    try {
      return JSON.parse(await readFile(path.join(root, name), "utf8"));
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code === "ENOENT") return null;
      throw error;
    }
  }

  /** Writes a temporary file, then renames it, so a kill leaves no half file. */
  async function write(name: string, value: unknown) {
    const file = path.join(root, name);
    await mkdir(path.dirname(file), { recursive: true });
    await writeFile(`${file}.tmp`, JSON.stringify(value, null, 2));
    await rename(`${file}.tmp`, file);
  }

  const readQueue = async () =>
    queueSchema.parse((await read("queue.json")) ?? []);
  const writeQueue = (queue: NightJob[]) =>
    write("queue.json", queueSchema.parse(queue));

  return {
    root,
    readQueue,
    /** Appends the jobs whose id and file the queue does not have yet. */
    async addJobs(jobs: NightJob[]) {
      const queue = await readQueue();
      const added = jobs.filter((job) => {
        const known = queue.some(
          (other) => other.id === job.id || other.file === job.file,
        );
        if (!known) queue.push(job);
        return !known;
      });
      if (added.length) await writeQueue(queue);
      return added;
    },
    async readJob(id: string) {
      const job = (await readQueue()).find((other) => other.id === id);
      if (!job) throw new Error(`No job ${id} in the queue.`);
      return job;
    },
    async updateJob(id: string, changes: Partial<NightJob>) {
      const queue = await readQueue();
      const index = queue.findIndex((job) => job.id === id);
      if (index < 0) throw new Error(`No job ${id} in the queue.`);
      queue[index] = { ...queue[index], ...changes };
      await writeQueue(queue);
      return queue[index];
    },
    async readNight() {
      const night = await read("night.json");
      return night ? nightSchema.parse(night) : null;
    },
    writeNight: (night: Night) => write("night.json", nightSchema.parse(night)),
    readCheckpoint: async (job: NightJob) =>
      (await read(checkpointName(job))) as AgentWorkflowCheckpoint | null,
    writeCheckpoint: (job: NightJob, checkpoint: AgentWorkflowCheckpoint) =>
      write(checkpointName(job), checkpoint),
  };
}

export type Store = ReturnType<typeof createStore>;
