import "server-only";
import { appendFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import { skillsPattern } from "@/modules/agents/server";

/** Moku's skills, and what a package manager leaves in the folder. */
const hidden = [skillsPattern, "node_modules/", ".pnpm-store/"];

/** Adds them to git's own `info/exclude`, so they reach no diff or commit. */
export async function hideFromGit(file: string) {
  const current = await readFile(file, "utf8").catch(() => "");
  const lines = current.split("\n");
  const missing = hidden.filter((line) => !lines.includes(line));
  if (!missing.length) return;
  await mkdir(path.dirname(file), { recursive: true });
  await appendFile(file, `\n${missing.join("\n")}\n`);
}
