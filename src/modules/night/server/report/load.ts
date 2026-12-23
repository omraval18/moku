import "server-only";
import { readFile } from "node:fs/promises";
import path from "node:path";
import { z } from "zod";
import {
  type LogLine,
  logLineSchema,
  type Night,
  type NightJob,
  nightJobSchema,
  nightSchema,
} from "@/modules/night/contract";

export type NightRecord = {
  night: Night | null;
  queue: NightJob[];
  lines: LogLine[];
};

/** Reads `state/`. A missing file is a night that has not got that far. */
export async function loadNight(root: string): Promise<NightRecord> {
  const read = (name: string) =>
    readFile(path.join(root, name), "utf8").catch(
      (error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return null;
        throw error;
      },
    );
  const [night, queue, log] = await Promise.all(
    ["night.json", "queue.json", "run.jsonl"].map(read),
  );
  return {
    night: night ? nightSchema.parse(JSON.parse(night)) : null,
    queue: z.array(nightJobSchema).parse(JSON.parse(queue ?? "[]")),
    lines: (log ?? "").split("\n").flatMap((line) => {
      // A kill can leave half a line.
      try {
        return [logLineSchema.parse(JSON.parse(line))];
      } catch {
        return [];
      }
    }),
  };
}
