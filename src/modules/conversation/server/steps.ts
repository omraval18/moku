import type { FileChange } from "@/modules/code/contract";
import type { Step } from "../contract";
import type { ToolResult } from "./agent-events";

type Input = Record<string, unknown>;

const maxOutput = 3_000;
const maxPatch = 6_000;

const kinds: Record<string, Step["kind"]> = {
  read_slice: "read",
  read_file: "read",
  load_skill: "read",
  list_dir: "read",
  tree_view: "read",
  grep: "search",
  glob: "search",
  apply_patch: "edit",
  write_file: "edit",
  edit_file: "edit",
  shell: "run",
};

const text = (value: unknown) => (typeof value === "string" ? value : "");
const lines = (value: unknown) =>
  text(value) ? text(value).replace(/\n$/, "").split("\n") : [];

/** A step as it starts, from the tool's name and what the agent passed it. */
export function startStep(name: string, input: Input): Step {
  const looks = /^(symbol|diff|find|read|repo)_/.test(name);
  const kind = kinds[name] ?? (looks ? "read" : "other");
  const files = kind === "edit" ? editsIn(input) : undefined;
  return {
    kind,
    title: titleOf(name, input, files).slice(0, 600),
    note: text(input.description) || undefined,
    state: "running",
    files,
  };
}

function titleOf(name: string, input: Input, files: FileChange[] = []) {
  if (files.length) return files.map(({ path }) => path).join(", ");
  const place = pathsIn(input).join(", ") || text(input.target_directory);
  if (name === "list_dir" || name === "tree_view") {
    return place && place !== "." ? place : "Project folder";
  }
  const known = [input.command, input.pattern, place, input.name];
  return known.map(text).find(Boolean) ?? name.replaceAll("_", " ");
}

/** Some tools take several files at once. */
function pathsIn(input: Input): string[] {
  const lists = Object.values(input).filter(Array.isArray).flat();
  const all = [input, ...lists].map((item) => text(item?.path));
  return [...new Set(all.filter(Boolean))];
}

/** An edit names its files one by one, each with the text before and after. */
function editsIn(input: Input): FileChange[] {
  const operations = Array.isArray(input.operations)
    ? input.operations
    : [input];
  const byPath = new Map<string, string[]>();
  for (const operation of operations) {
    const { from, to } = operation;
    const path = to ? `${text(from)} → ${text(to)}` : text(operation.path);
    if (!path) continue;
    const changed = compare(
      lines(operation.search),
      lines(operation.replace ?? operation.contents ?? operation.content),
    );
    byPath.set(path, [...(byPath.get(path) ?? []), ...changed]);
  }
  return [...byPath].map(([path, changed]) => ({
    path,
    added: changed.filter((line) => line.startsWith("+")).length,
    removed: changed.filter((line) => line.startsWith("-")).length,
    patch: changed.join("\n").slice(0, maxPatch),
  }));
}

/** Agents repeat lines around a change, to say where it goes. */
function compare(before: string[], after: string[]) {
  const shorter = Math.min(before.length, after.length);
  let start = 0;
  while (start < shorter && before[start] === after[start]) start++;
  let end = 0;
  while (end < shorter - start && before.at(-1 - end) === after.at(-1 - end)) {
    end++;
  }
  const changed = (all: string[], mark: string) =>
    all.slice(start, all.length - end).map((line) => mark + line);
  return [...changed(before, "-"), ...changed(after, "+")];
}

/** The same step with its end. Only a command's output is worth keeping. */
export function endStep(step: Step, { status, content }: ToolResult): Step {
  const isBad = status !== "done";
  const printed = [content.stdout, content.stderr, content.output]
    .map(text)
    .filter((part) => part.trim())
    .join("\n");
  const reason =
    text(content.reason) || text(content.message) || text(content.error);
  const output = (step.kind === "run" && printed) || (isBad && reason) || "";
  return { ...step, state: status, output: shorten(output) || undefined };
}

/** The start of an output says what ran, its end how it went. */
function shorten(output: string) {
  // biome-ignore lint/suspicious/noControlCharactersInRegex: colors of a terminal
  const plain = output.replace(/\u001b\[[0-9;]*[A-Za-z]/g, "").trim();
  if (plain.length <= maxOutput) return plain;
  const start = plain.slice(0, maxOutput / 3);
  return `${start}\n…\n${plain.slice((-maxOutput * 2) / 3)}`;
}
