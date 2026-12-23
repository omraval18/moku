import { mkdtemp, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";
import { afterEach, beforeEach } from "vitest";

let folder: string;

beforeEach(async () => {
  folder = await mkdtemp(path.join(tmpdir(), "moku-test-"));
  process.env.MOKU_DATA_DIR = folder;
});

afterEach(() => rm(folder, { recursive: true, force: true }));
