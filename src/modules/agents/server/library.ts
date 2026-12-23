import "server-only";
import { createHash } from "node:crypto";
import { parse } from "yaml";
import { AppError } from "@/shared/server";
import { type Skill, skillLimits } from "../contract";
import type { AddFromLibrary, LibraryPreview } from "../library";
import { download, ratingsOf } from "./library-api";
import { type SkillFile, skillFiles } from "./skill-files";
import { skills } from "./store";

const maxFiles = 200;
const maxCharacters = 2_000_000;
/** Text an agent reads. Scripts stay out: a stranger's code must not run here. */
const isText = /\.(mdx?|txt|csv|json|ya?ml)$/i;
/** Plain relative paths only, with no hidden folder and no way up. */
const isSafe = /^(?!\.)[\w ()@+-][\w .()@+-]*(\/(?!\.)[\w .()@+-]+)*$/;

/** Moku writes its own header later, so hooks and tool rights are dropped. */
function readSkill(id: string, text: string) {
  const [, header, body] =
    text.match(/^\uFEFF?---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/) ?? [];
  let meta: { name?: unknown; description?: unknown } = {};
  try {
    meta = parse(header ?? "") ?? {};
  } catch {
    // A broken header costs the description, not the skill.
  }
  const shorten = (value: unknown, max: number) =>
    typeof value === "string" ? value.trim().slice(0, max) : "";
  return {
    name: shorten(meta.name, 60) || (id.split("/")[2] as string).slice(0, 60),
    description: shorten(meta.description, skillLimits.description),
    content: (body ?? text).trim(),
  };
}

async function fetchSkill(id: string) {
  const { files } = await download(id);
  const main = files.find(({ path }) => path === "SKILL.md");
  if (!main) throw new AppError("not_found", "This skill has no SKILL.md");
  const linked = files.filter((file) => file !== main);
  const isKept = ({ path }: { path: string }) =>
    isText.test(path) && isSafe.test(path);
  const kept: SkillFile[] = linked
    .filter(isKept)
    .map(({ path, contents }) => ({ path, content: contents }));
  const skill = readSkill(id, main.contents);
  const size = kept.reduce((sum, { content }) => sum + content.length, 0);
  if (
    !skill.content ||
    skill.content.length > skillLimits.content ||
    kept.length > maxFiles ||
    size > maxCharacters
  ) {
    throw new AppError("invalid_request", "This skill is empty or too big");
  }
  const hash = createHash("sha256")
    .update(JSON.stringify([skill, kept]))
    .digest("hex");
  const skipped = linked.filter((file) => !isKept(file));
  return { skill, kept, skipped: skipped.map(({ path }) => path), hash };
}

export async function previewSkill(id: string): Promise<LibraryPreview> {
  const [{ skill, kept, skipped, hash }, ratings] = await Promise.all([
    fetchSkill(id),
    ratingsOf(id),
  ]);
  const files = kept.map(({ path }) => path);
  return { id, hash, ...skill, files, skipped, ratings };
}

/** Saves a copy. Later changes on skills.sh do not reach it. */
export async function addSkill({ id, hash }: AddFromLibrary): Promise<Skill> {
  const { skill, kept, hash: current } = await fetchSkill(id);
  if (current !== hash) {
    throw new AppError(
      "conflict",
      "This skill has just changed on skills.sh. Open it again to see the new text.",
    );
  }
  const source = { id, files: kept.length };
  const added = await skills.create({ ...skill, source });
  if (kept.length) await skillFiles(added.id).update(() => kept);
  return added;
}

export async function removeSkill(id: string) {
  await skills.remove(id);
  await skillFiles(id).remove();
}
