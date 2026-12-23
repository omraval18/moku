import "server-only";
import { existsSync } from "node:fs";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { CodeCheck, ReadyCode } from "../contract";
import { detectCommands } from "./commands";

const languages: Record<string, string> = {
  ts: "TypeScript",
  tsx: "TypeScript",
  js: "JavaScript",
  jsx: "JavaScript",
  mjs: "JavaScript",
  py: "Python",
  go: "Go",
  rs: "Rust",
  java: "Java",
  kt: "Kotlin",
  rb: "Ruby",
  php: "PHP",
  cs: "C#",
  swift: "Swift",
  c: "C",
  cpp: "C++",
};
const frameworks: Record<string, string> = {
  next: "Next.js",
  react: "React",
  vue: "Vue",
  svelte: "Svelte",
  "@angular/core": "Angular",
  express: "Express",
  fastify: "Fastify",
  "@nestjs/core": "NestJS",
};

/** Read from the files themselves. No agent is asked and nothing is run. */
export async function inspect(
  folder: string,
): Promise<Pick<ReadyCode, "files" | "stack" | "checks">> {
  const entries = await readdir(folder, {
    recursive: true,
    withFileTypes: true,
  });
  const files = entries.filter((entry) => entry.isFile());
  const counts = new Map<string, number>();
  for (const { name } of files) {
    const language = languages[path.extname(name).slice(1)];
    if (language) counts.set(language, (counts.get(language) ?? 0) + 1);
  }
  const byUse = [...counts].sort(([, a], [, b]) => b - a);
  const stack = byUse.slice(0, 2).map(([language]) => language);

  const { dependencies = {}, devDependencies = {} } = await manifest(folder);
  const used = { ...dependencies, ...devDependencies };
  const framework = Object.keys(frameworks).find((name) => name in used);
  if (framework) stack.push(frameworks[framework]);
  return { files: files.length, stack, checks: await checksOf(folder) };
}

async function manifest(folder: string) {
  const file = path.join(folder, "package.json");
  if (!existsSync(file)) return {};
  try {
    return JSON.parse(await readFile(file, "utf8"));
  } catch {
    return {};
  }
}

/** The same commands Judge finds at night, by what they check. */
async function checksOf(folder: string): Promise<CodeCheck[]> {
  const commands = await detectCommands(folder).catch(() => []);
  const text = commands.map((command) => command.join(" "));
  const kinds: [CodeCheck, RegExp][] = [
    ["typecheck", / run type-?check$| tsc /],
    ["test", / run test$/],
    ["build", / run build$/],
  ];
  return kinds
    .filter(([, pattern]) => text.some((command) => pattern.test(command)))
    .map(([kind]) => kind);
}
